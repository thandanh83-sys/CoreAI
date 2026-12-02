#!/usr/bin/env python3
"""Loopback-only OpenAI-compatible HTTP server for a trained OM-0 checkpoint."""
from __future__ import annotations
import json
import re
import hmac
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
if __package__:
    from .om0_model import ByteTokenizer, torch
    from .om0_training import _choose_device, load_model
else:
    from om0_model import ByteTokenizer, torch
    from om0_training import _choose_device, load_model
MAX_HTTP_BODY_BYTES = 1_048_576
LANGUAGE_TAG_PATTERN = re.compile(r"^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$")


def validate_language_tag(value: object, field_name: str) -> str | None:
    """Validate an optional user-supplied BCP-47 language tag."""
    if value is None:
        return None
    if not isinstance(value, str) or len(value) > 35 or not LANGUAGE_TAG_PATTERN.fullmatch(value):
        raise ValueError(field_name + " must be a valid BCP-47 language tag")
    return value


def is_authorized(authorization: str | None, token: str | None) -> bool:
    if not token:
        return True
    if not isinstance(authorization, str) or not authorization.startswith("Bearer "):
        return False
    return hmac.compare_digest(authorization[7:], token)


def serve(args) -> None:
    host = getattr(args, "host", "127.0.0.1")
    token = os.environ.get("OPENMIND_MODEL_SERVER_TOKEN", "").strip() or None
    if host not in ("127.0.0.1", "localhost", "::1") and (not token or len(token) < 32):
        raise RuntimeError("OPENMIND_MODEL_SERVER_TOKEN with at least 32 characters is required when OM-0 binds beyond loopback")
    device = _choose_device(args.device)
    model, _ = load_model(Path(args.checkpoint), device)
    tokenizer = ByteTokenizer()

    class Handler(BaseHTTPRequestHandler):
        server_version = "OpenMind-OM0/0.2"

        def _send_json(self, status: int, payload: dict):
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(body)

        def _authorized(self):
            return is_authorized(self.headers.get("Authorization"), token)

        def do_GET(self):
            if self.path == "/health":
                return self._send_json(200, {"ok": True, "model": "openmind-om0"})
            if self.path == "/v1/models":
                if not self._authorized():
                    return self._send_json(401, {"error": {"message": "Unauthorized"}})
                return self._send_json(200, {
                    "object": "list",
                    "data": [{"id": "openmind-om0", "object": "model", "owned_by": "openmind"}],
                })
            return self._send_json(404, {"error": {"message": "Not found"}})

        def do_POST(self):
            if self.path != "/v1/chat/completions":
                return self._send_json(404, {"error": {"message": "Not found"}})
            if not self._authorized():
                return self._send_json(401, {"error": {"message": "Unauthorized"}})
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if length < 1 or length > MAX_HTTP_BODY_BYTES:
                    return self._send_json(413, {"error": {"message": "Request body size is invalid"}})
                request = json.loads(self.rfile.read(length).decode("utf-8"))
                if not isinstance(request, dict):
                    return self._send_json(400, {"error": {"message": "request body must be a JSON object"}})
                input_language = validate_language_tag(request.get("input_language"), "input_language")
                output_language = validate_language_tag(request.get("output_language"), "output_language")
                messages = request.get("messages")
                if not isinstance(messages, list) or not messages:
                    return self._send_json(400, {"error": {"message": "messages must be a non-empty array"}})
                sections = []
                if input_language:
                    sections.append("System: User-supplied input language hint (BCP-47): " + input_language)
                if output_language:
                    sections.append("System: Respond using the language identified by BCP-47 tag " + output_language + ".")
                else:
                    sections.append("System: Respond in the language of the latest user message.")
                for message in messages:
                    if not isinstance(message, dict) or message.get("role") not in ("system", "user", "assistant"):
                        return self._send_json(400, {"error": {"message": "unsupported message format"}})
                    content = message.get("content")
                    if not isinstance(content, str):
                        return self._send_json(400, {"error": {"message": "message content must be text"}})
                    sections.append(f"{message['role'].capitalize()}: {content}")
                prompt = "\n".join(sections) + "\nAssistant:"
                prompt_ids = tokenizer.encode(prompt, add_bos=True, add_eos=False)
                input_ids = torch.tensor([prompt_ids], dtype=torch.long, device=device)
                max_new_tokens = request.get("max_tokens", 128)
                if isinstance(max_new_tokens, bool) or not isinstance(max_new_tokens, int):
                    max_new_tokens = 128
                max_new_tokens = max(1, min(max_new_tokens, 512))
                temperature = request.get("temperature", 0.8)
                if isinstance(temperature, bool) or not isinstance(temperature, (int, float)) or not 0 <= temperature <= 2:
                    temperature = 0.8
                if not self.server.inference_slots.acquire(blocking=False):
                    return self._send_json(503, {"error": {"message": "OM-0 inference capacity is busy"}})
                try:
                    output = model.generate(input_ids, max_new_tokens=max_new_tokens,
                                            temperature=float(temperature), top_k=40)
                finally:
                    self.server.inference_slots.release()
                completion = tokenizer.decode(output[0, len(prompt_ids):].tolist())
                self._send_json(200, {
                    "id": "om0-local",
                    "object": "chat.completion",
                    "model": "openmind-om0",
                    "choices": [{"index": 0, "message": {"role": "assistant", "content": completion},
                                 "finish_reason": "stop"}],
                    "usage": {"prompt_tokens": len(prompt_ids),
                              "completion_tokens": len(output[0]) - len(prompt_ids)},
                    "openmind_language": {
                        "input_language_hint": input_language or "auto",
                        "requested_output_language": output_language or "match-input",
                    },
                })
            except (UnicodeDecodeError, json.JSONDecodeError, ValueError, TypeError) as error:
                self._send_json(400, {"error": {"message": str(error)}})

        def log_message(self, _format, *_args):
            return

    server = ThreadingHTTPServer((host, args.host_port), Handler)
    server.inference_slots = threading.BoundedSemaphore(1)
    print(f"OpenMind OM-0 native API at http://{host}:{args.host_port}/v1")
    print(f"Checkpoint: {args.checkpoint}; device: {device}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping OM-0 server.")
    finally:
        server.server_close()
