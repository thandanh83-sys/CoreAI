#!/usr/bin/env python3
"""OpenMind OM-0: an original byte-level decoder Transformer for from-scratch training.

No pretrained checkpoint, external tokenizer, remote dataset or upstream model code
is loaded. Supply a corpus that you own or are licensed to use.
"""
from __future__ import annotations

import argparse
import json
import math
import random
from dataclasses import asdict, dataclass
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Iterable

try:
    import torch
    from torch import nn
    from torch.nn import functional as F
except ImportError:
    torch = None
    nn = None
    F = None

TOKENIZER_VERSION = "openmind-byte-v1"
CHECKPOINT_SCHEMA_VERSION = 1
MAX_HTTP_BODY_BYTES = 1_048_576


class ByteTokenizer:
    """UTF-8 byte tokenizer. IDs 0..255 represent literal bytes."""
    PAD_ID = 256
    BOS_ID = 257
    EOS_ID = 258
    VOCAB_SIZE = 259

    def encode(self, text: str, *, add_bos: bool = True, add_eos: bool = True) -> list[int]:
        if not isinstance(text, str):
            raise TypeError("text must be a string")
        ids = list(text.encode("utf-8"))
        if add_bos:
            ids.insert(0, self.BOS_ID)
        if add_eos:
            ids.append(self.EOS_ID)
        return ids

    def decode(self, token_ids: Iterable[int], *, skip_special: bool = True) -> str:
        output = bytearray()
        for token_id in token_ids:
            if not isinstance(token_id, int):
                raise TypeError("token IDs must be integers")
            if 0 <= token_id <= 255:
                output.append(token_id)
            elif not skip_special and token_id not in (self.PAD_ID, self.BOS_ID, self.EOS_ID):
                raise ValueError("token ID is outside the tokenizer vocabulary")
        return output.decode("utf-8", errors="replace")


@dataclass(frozen=True)
class ModelConfig:
    vocab_size: int = ByteTokenizer.VOCAB_SIZE
    max_seq_len: int = 256
    d_model: int = 128
    n_layers: int = 4
    n_heads: int = 4
    dropout: float = 0.1
    rms_norm_eps: float = 1e-6

    def validate(self) -> "ModelConfig":
        if self.vocab_size != ByteTokenizer.VOCAB_SIZE:
            raise ValueError("OM-0 requires vocab_size=259")
        if self.max_seq_len < 8 or self.d_model < 16:
            raise ValueError("max_seq_len must be >= 8 and d_model must be >= 16")
        if self.n_layers < 1 or self.n_heads < 1 or self.d_model % self.n_heads:
            raise ValueError("n_layers/n_heads must be positive and d_model divisible by n_heads")
        if not 0.0 <= self.dropout < 1.0:
            raise ValueError("dropout must be in [0, 1)")
        if self.rms_norm_eps <= 0:
            raise ValueError("rms_norm_eps must be positive")
        return self


if torch is not None:
    class RMSNorm(nn.Module):
        def __init__(self, width: int, eps: float = 1e-6):
            super().__init__()
            self.weight = nn.Parameter(torch.ones(width))
            self.eps = eps

        def forward(self, value):
            scale = torch.rsqrt(value.pow(2).mean(dim=-1, keepdim=True) + self.eps)
            return value * scale * self.weight


    class CausalSelfAttention(nn.Module):
        def __init__(self, config: ModelConfig):
            super().__init__()
            self.heads = config.n_heads
            self.head_dim = config.d_model // config.n_heads
            self.qkv = nn.Linear(config.d_model, 3 * config.d_model, bias=False)
            self.projection = nn.Linear(config.d_model, config.d_model, bias=False)
            self.attention_dropout = nn.Dropout(config.dropout)
            self.residual_dropout = nn.Dropout(config.dropout)

        def forward(self, value):
            batch, sequence, width = value.shape
            q, k, v = self.qkv(value).chunk(3, dim=-1)

            def split_heads(tensor):
                return tensor.view(batch, sequence, self.heads, self.head_dim).transpose(1, 2)

            q, k, v = split_heads(q), split_heads(k), split_heads(v)
            scores = torch.matmul(q, k.transpose(-2, -1)) / math.sqrt(self.head_dim)
            causal = torch.ones(sequence, sequence, device=value.device, dtype=torch.bool).tril()
            scores = scores.masked_fill(~causal, torch.finfo(scores.dtype).min)
            weights = self.attention_dropout(torch.softmax(scores, dim=-1))
            attended = torch.matmul(weights, v).transpose(1, 2).contiguous().view(batch, sequence, width)
            return self.residual_dropout(self.projection(attended))


    class SwiGLU(nn.Module):
        def __init__(self, config: ModelConfig):
            super().__init__()
            hidden = 4 * config.d_model
            self.gate = nn.Linear(config.d_model, hidden, bias=False)
            self.up = nn.Linear(config.d_model, hidden, bias=False)
            self.down = nn.Linear(hidden, config.d_model, bias=False)
            self.dropout = nn.Dropout(config.dropout)

        def forward(self, value):
            gated = F.silu(self.gate(value)) * self.up(value)
            return self.dropout(self.down(gated))


    class TransformerBlock(nn.Module):
        def __init__(self, config: ModelConfig):
            super().__init__()
            self.attention_norm = RMSNorm(config.d_model, config.rms_norm_eps)
            self.attention = CausalSelfAttention(config)
            self.mlp_norm = RMSNorm(config.d_model, config.rms_norm_eps)
            self.mlp = SwiGLU(config)

        def forward(self, value):
            value = value + self.attention(self.attention_norm(value))
            return value + self.mlp(self.mlp_norm(value))


    class OpenMindDecoderLM(nn.Module):
        """Compact decoder-only Transformer initialized from random parameters."""

        def __init__(self, config: ModelConfig | None = None):
            super().__init__()
            self.config = (config or ModelConfig()).validate()
            self.token_embedding = nn.Embedding(self.config.vocab_size, self.config.d_model)
            self.position_embedding = nn.Embedding(self.config.max_seq_len, self.config.d_model)
            self.input_dropout = nn.Dropout(self.config.dropout)
            self.blocks = nn.ModuleList(
                TransformerBlock(self.config) for _ in range(self.config.n_layers)
            )
            self.final_norm = RMSNorm(self.config.d_model, self.config.rms_norm_eps)
            self.lm_head = nn.Linear(self.config.d_model, self.config.vocab_size, bias=False)
            self.lm_head.weight = self.token_embedding.weight
            self.apply(self._initialize)

        @staticmethod
        def _initialize(module):
            if isinstance(module, (nn.Linear, nn.Embedding)):
                nn.init.normal_(module.weight, mean=0.0, std=0.02)

        def forward(self, input_ids, targets=None):
            if input_ids.ndim != 2:
                raise ValueError("input_ids must have shape [batch, sequence]")
            batch, sequence = input_ids.shape
            if sequence < 1 or sequence > self.config.max_seq_len:
                raise ValueError("sequence length exceeds the model context window")
            positions = torch.arange(sequence, device=input_ids.device)
            hidden = self.input_dropout(
                self.token_embedding(input_ids) + self.position_embedding(positions)[None, :, :]
            )
            for block in self.blocks:
                hidden = block(hidden)
            logits = self.lm_head(self.final_norm(hidden))
            loss = None
            if targets is not None:
                if targets.shape != input_ids.shape:
                    raise ValueError("targets must match input_ids shape")
                loss = F.cross_entropy(
                    logits.reshape(-1, logits.size(-1)),
                    targets.reshape(-1),
                    ignore_index=ByteTokenizer.PAD_ID,
                )
            return logits, loss

        @torch.no_grad()
        def generate(self, input_ids, *, max_new_tokens: int = 100,
                     temperature: float = 0.8, top_k: int = 40,
                     eos_token_id: int | None = ByteTokenizer.EOS_ID):
            if max_new_tokens < 0 or temperature < 0 or top_k < 0:
                raise ValueError("generation limits and sampling parameters cannot be negative")
            generated = input_ids
            for _ in range(max_new_tokens):
                context = generated[:, -self.config.max_seq_len:]
                logits, _ = self(context)
                next_logits = logits[:, -1, :]
                if temperature == 0:
                    next_token = torch.argmax(next_logits, dim=-1, keepdim=True)
                else:
                    next_logits = next_logits / temperature
                    if top_k > 0:
                        limit = min(top_k, next_logits.size(-1))
                        threshold = torch.topk(next_logits, limit, dim=-1).values[:, -1, None]
                        next_logits = next_logits.masked_fill(next_logits < threshold, float("-inf"))
                    probabilities = torch.softmax(next_logits, dim=-1)
                    next_token = torch.multinomial(probabilities, num_samples=1)
                generated = torch.cat((generated, next_token), dim=1)
                if eos_token_id is not None and torch.all(next_token == eos_token_id):
                    break
            return generated
else:
    class OpenMindDecoderLM:
        def __init__(self, config: ModelConfig | None = None):
            raise RuntimeError("PyTorch is required for OM-0 training and inference")


def _require_torch():
    if torch is None:
        raise RuntimeError("PyTorch is required. Install it in the local Python environment first.")


def _read_teacher_jsonl(file_path: Path, tokenizer: ByteTokenizer) -> list[int]:
    """Load only human-approved, provenance-checked local teacher samples."""
    from teacher_data_pipeline import load_teacher_registry

    teachers = load_teacher_registry()
    token_ids: list[int] = []
    approved_count = 0
    with file_path.open("r", encoding="utf-8") as handle:
        for line_number, line in enumerate(handle, start=1):
            if not line.strip():
                continue
            try:
                record = json.loads(line)
            except json.JSONDecodeError as error:
                raise ValueError(f"{file_path}:{line_number}: invalid JSON: {error}") from error
            if not isinstance(record, dict):
                raise ValueError(f"{file_path}:{line_number}: each JSONL row must be an object")

            review_status = record.get("review_status")
            if review_status in ("pending", "rejected"):
                continue
            if review_status != "approved":
                raise ValueError(f"{file_path}:{line_number}: review_status must be pending, approved or rejected")

            reviewer = record.get("reviewed_by")
            if not isinstance(reviewer, str) or not reviewer.strip():
                raise ValueError(f"{file_path}:{line_number}: approved rows require reviewed_by")

            prompt = record.get("prompt")
            response = record.get("response")
            if not isinstance(prompt, str) or not prompt.strip():
                raise ValueError(f"{file_path}:{line_number}: approved rows require a non-empty prompt")
            if not isinstance(response, str) or not response.strip():
                raise ValueError(f"{file_path}:{line_number}: approved rows require a non-empty response")

            provenance = record.get("provenance")
            if not isinstance(provenance, dict) or provenance.get("source_kind") != "local-open-weights-teacher":
                raise ValueError(f"{file_path}:{line_number}: unsupported teacher data provenance")
            teacher_id = provenance.get("teacher_id")
            profile = teachers.get(teacher_id)
            if not profile or not profile.get("enabled") or not profile.get("distillation_allowed"):
                raise ValueError(f"{file_path}:{line_number}: teacher is not approved in CATALOG/index.json")
            if provenance.get("provider") != "ollama-local":
                raise ValueError(f"{file_path}:{line_number}: only local Ollama teacher output is accepted")
            for field in ("model_tag", "weight_license", "license_url"):
                if provenance.get(field) != profile.get(field):
                    raise ValueError(f"{file_path}:{line_number}: teacher {field} does not match catalog")

            conversation = f"User:\n{prompt.strip()}\nAssistant:\n{response.strip()}\n"
            token_ids.extend(tokenizer.encode(conversation))
            approved_count += 1

    if approved_count == 0:
        return []
    return token_ids


def _read_corpus(data_path: Path, tokenizer: ByteTokenizer) -> list[int]:
    if not data_path.exists():
        raise FileNotFoundError(f"Training corpus does not exist: {data_path}")
    if data_path.is_file():
        if data_path.suffix.lower() not in (".txt", ".jsonl"):
            raise ValueError("A training file must use .txt or reviewed .jsonl")
        files = [data_path]
    else:
        files = sorted([*data_path.rglob("*.txt"), *data_path.rglob("*.jsonl")])
    if not files:
        raise ValueError("No .txt or .jsonl training files found in the supplied corpus directory")

    token_ids: list[int] = []
    for file_path in files:
        if file_path.suffix.lower() == ".jsonl":
            token_ids.extend(_read_teacher_jsonl(file_path, tokenizer))
            continue
        text = file_path.read_text(encoding="utf-8")
        if text.strip():
            token_ids.extend(tokenizer.encode(text))
    if not token_ids:
        raise ValueError(
            "No usable training text found. Teacher JSONL rows must be manually reviewed and marked approved."
        )
    return token_ids


def _choose_device(requested: str):
    _require_torch()
    if requested != "auto":
        if requested == "cuda" and not torch.cuda.is_available():
            raise RuntimeError("CUDA was requested but is unavailable")
        if requested == "mps" and not (hasattr(torch.backends, "mps") and torch.backends.mps.is_available()):
            raise RuntimeError("MPS was requested but is unavailable")
        return torch.device(requested)
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def _sample_batch(tokens, batch_size: int, sequence_length: int, device):
    if tokens.numel() <= sequence_length + 1:
        raise ValueError("Corpus split is too small for the configured sequence length")
    starts = torch.randint(0, tokens.numel() - sequence_length - 1, (batch_size,))
    x = torch.stack([tokens[start:start + sequence_length] for start in starts])
    y = torch.stack([tokens[start + 1:start + sequence_length + 1] for start in starts])
    return x.to(device), y.to(device)


def _estimate_loss(model, tokens, *, batch_size: int, sequence_length: int, device, batches: int = 5):
    model.eval()
    values = []
    with torch.no_grad():
        for _ in range(batches):
            x, y = _sample_batch(tokens, batch_size, sequence_length, device)
            _, loss = model(x, y)
            values.append(float(loss.item()))
    model.train()
    return sum(values) / len(values)


def _load_checkpoint_file(checkpoint_path: Path, device):
    if not checkpoint_path.is_file():
        raise FileNotFoundError("OM-0 checkpoint does not exist: " + str(checkpoint_path))
    checkpoint = torch.load(checkpoint_path, map_location=device, weights_only=True)
    if not isinstance(checkpoint, dict):
        raise ValueError("OM-0 checkpoint must be a dictionary")
    if checkpoint.get("schema_version") != CHECKPOINT_SCHEMA_VERSION:
        raise ValueError("Unsupported OM-0 checkpoint schema")
    if checkpoint.get("model_id") != "openmind-om0" or checkpoint.get("tokenizer") != TOKENIZER_VERSION:
        raise ValueError("Checkpoint identity or tokenizer version is invalid")
    if not isinstance(checkpoint.get("model_config"), dict) or not isinstance(checkpoint.get("state_dict"), dict):
        raise ValueError("Checkpoint is missing model configuration or weights")
    return checkpoint


def train(args) -> dict:
    _require_torch()
    random.seed(args.seed)
    torch.manual_seed(args.seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(args.seed)

    device = _choose_device(args.device)
    resume_checkpoint = None
    if args.resume:
        resume_checkpoint = _load_checkpoint_file(Path(args.resume), device)
        config = ModelConfig(**resume_checkpoint["model_config"]).validate()
        if args.seq_len is not None and args.seq_len != config.max_seq_len:
            raise ValueError(
                "Resume checkpoint uses seq_len=" + str(config.max_seq_len)
                + "; omit --seq-len or use that exact value"
            )
        sequence_length = config.max_seq_len
    else:
        sequence_length = args.seq_len or 128
        config = ModelConfig(
            max_seq_len=sequence_length, d_model=args.d_model, n_layers=args.layers,
            n_heads=args.heads, dropout=args.dropout,
        ).validate()

    token_ids = _read_corpus(Path(args.data), ByteTokenizer())
    split = int(len(token_ids) * 0.9)
    train_tokens = torch.tensor(token_ids[:split], dtype=torch.long)
    validation_tokens = torch.tensor(token_ids[split:], dtype=torch.long)
    if train_tokens.numel() <= sequence_length + 1 or validation_tokens.numel() <= sequence_length + 1:
        raise ValueError("Corpus must contain enough tokens for 90% training and 10% validation")

    if resume_checkpoint is None:
        model = OpenMindDecoderLM(config).to(device)
        optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
        start_step = 0
        best_validation_loss = float("inf")
    else:
        model = OpenMindDecoderLM(config).to(device)
        model.load_state_dict(resume_checkpoint["state_dict"], strict=True)
        optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
        optimizer_state = resume_checkpoint.get("optimizer_state_dict")
        optimizer_restored = isinstance(optimizer_state, dict)
        if optimizer_restored:
            optimizer.load_state_dict(optimizer_state)
            for group in optimizer.param_groups:
                group["lr"] = args.learning_rate
        training_state = resume_checkpoint.get("training", {})
        start_step = max(0, int(training_state.get("steps", 0)))
        try:
            best_validation_loss = float(training_state.get("best_validation_loss", float("inf")))
        except (TypeError, ValueError):
            best_validation_loss = float("inf")
        print(
            "Resuming OM-0 from " + str(args.resume) + " at step " + str(start_step)
            + "; optimizer_state="
            + ("restored" if optimizer_restored else "not present (fresh AdamW state)")
        )

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if resume_checkpoint is not None and Path(args.resume).resolve() != output_path.resolve():
        # Preserve the starting checkpoint at the requested destination even if
        # the new validation loss does not beat the previous run's best value.
        torch.save(resume_checkpoint, output_path)

    parameter_count = sum(parameter.numel() for parameter in model.parameters())
    print(
        "OM-0 training on " + str(device) + "; parameters=" + format(parameter_count, ",")
        + "; additional_steps=" + str(args.steps)
        + "; total_target_step=" + str(start_step + args.steps)
    )
    print(
        "Corpus byte-tokens=" + format(len(token_ids), ",")
        + "; train=" + format(train_tokens.numel(), ",")
        + "; validation=" + format(validation_tokens.numel(), ",")
        + "; sequence_length=" + str(sequence_length)
    )

    for step in range(start_step + 1, start_step + args.steps + 1):
        x, y = _sample_batch(train_tokens, args.batch_size, sequence_length, device)
        model.train()
        _, loss = model(x, y)
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), args.grad_clip)
        optimizer.step()
        if step == start_step + 1 or step % args.eval_every == 0 or step == start_step + args.steps:
            train_loss = _estimate_loss(
                model, train_tokens, batch_size=args.batch_size,
                sequence_length=sequence_length, device=device,
            )
            validation_loss = _estimate_loss(
                model, validation_tokens, batch_size=args.batch_size,
                sequence_length=sequence_length, device=device,
            )
            print("step=" + str(step) + " train_loss=" + format(train_loss, ".4f")
                  + " validation_loss=" + format(validation_loss, ".4f"))
            if validation_loss < best_validation_loss:
                best_validation_loss = validation_loss
                checkpoint = {
                    "schema_version": CHECKPOINT_SCHEMA_VERSION,
                    "model_id": "openmind-om0",
                    "model_config": asdict(config),
                    "tokenizer": TOKENIZER_VERSION,
                    "state_dict": model.state_dict(),
                    "optimizer_state_dict": optimizer.state_dict(),
                    "training": {
                        "steps": step,
                        "seed": args.seed,
                        "best_validation_loss": best_validation_loss,
                        "initialization": "random",
                        "created_by": "OpenMind OM-0",
                        "continued_from": str(args.resume) if args.resume else None,
                    },
                }
                torch.save(checkpoint, output_path)

    print("Best checkpoint saved to " + str(output_path))
    return {
        "ok": True,
        "checkpoint": str(output_path),
        "best_validation_loss": best_validation_loss,
        "completed_steps": start_step + args.steps,
    }


def load_model(checkpoint_path: Path, device):
    _require_torch()
    checkpoint = _load_checkpoint_file(checkpoint_path, device)
    config = ModelConfig(**checkpoint["model_config"]).validate()
    model = OpenMindDecoderLM(config).to(device)
    model.load_state_dict(checkpoint["state_dict"], strict=True)
    model.eval()
    return model, checkpoint


def generate(args) -> str:
    device = _choose_device(args.device)
    model, _ = load_model(Path(args.checkpoint), device)
    tokenizer = ByteTokenizer()
    prompt_ids = tokenizer.encode(args.prompt, add_bos=True, add_eos=False)
    input_ids = torch.tensor([prompt_ids], dtype=torch.long, device=device)
    output = model.generate(input_ids, max_new_tokens=args.max_new_tokens,
                            temperature=args.temperature, top_k=args.top_k)
    text = tokenizer.decode(output[0, len(prompt_ids):].tolist())
    print(text, end="")
    return text


def serve(args) -> None:
    device = _choose_device(args.device)
    model, _ = load_model(Path(args.checkpoint), device)
    tokenizer = ByteTokenizer()

    class Handler(BaseHTTPRequestHandler):
        server_version = "OpenMind-OM0/0.1"

        def _send_json(self, status: int, payload: dict):
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.path == "/health":
                return self._send_json(200, {"ok": True, "model": "openmind-om0"})
            if self.path == "/v1/models":
                return self._send_json(200, {
                    "object": "list",
                    "data": [{"id": "openmind-om0", "object": "model", "owned_by": "openmind"}],
                })
            return self._send_json(404, {"error": {"message": "Not found"}})

        def do_POST(self):
            if self.path != "/v1/chat/completions":
                return self._send_json(404, {"error": {"message": "Not found"}})
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if length < 1 or length > MAX_HTTP_BODY_BYTES:
                    return self._send_json(413, {"error": {"message": "Request body size is invalid"}})
                request = json.loads(self.rfile.read(length).decode("utf-8"))
                if not isinstance(request, dict):
                    return self._send_json(400, {"error": {"message": "request body must be a JSON object"}})
                messages = request.get("messages")
                if not isinstance(messages, list) or not messages:
                    return self._send_json(400, {"error": {"message": "messages must be a non-empty array"}})
                sections = []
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
                if not isinstance(max_new_tokens, int):
                    max_new_tokens = 128
                max_new_tokens = max(1, min(max_new_tokens, 512))
                temperature = request.get("temperature", 0.8)
                if not isinstance(temperature, (int, float)) or not 0 <= temperature <= 2:
                    temperature = 0.8
                output = model.generate(input_ids, max_new_tokens=max_new_tokens,
                                        temperature=float(temperature), top_k=40)
                completion = tokenizer.decode(output[0, len(prompt_ids):].tolist())
                self._send_json(200, {
                    "id": "om0-local",
                    "object": "chat.completion",
                    "model": "openmind-om0",
                    "choices": [{"index": 0, "message": {"role": "assistant", "content": completion},
                                 "finish_reason": "stop"}],
                    "usage": {"prompt_tokens": len(prompt_ids),
                              "completion_tokens": len(output[0]) - len(prompt_ids)},
                })
            except (UnicodeDecodeError, json.JSONDecodeError, ValueError, TypeError) as error:
                self._send_json(400, {"error": {"message": str(error)}})

        def log_message(self, _format, *_args):
            return

    server = ThreadingHTTPServer(("127.0.0.1", args.host_port), Handler)
    print(f"OpenMind OM-0 local API at http://127.0.0.1:{args.host_port}/v1 (loopback only)")
    print(f"Checkpoint: {args.checkpoint}; device: {device}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping OM-0 server.")
    finally:
        server.server_close()


def build_parser():
    parser = argparse.ArgumentParser(description="OpenMind OM-0 from-scratch byte-level language model")
    commands = parser.add_subparsers(dest="command", required=True)
    train_parser = commands.add_parser("train", help="Train OM-0 from random initialization")
    train_parser.add_argument("--data", required=True, help="Owned/licensed .txt corpus or directory containing .txt and human-approved teacher .jsonl files")
    train_parser.add_argument("--output", default="artifacts/openmind-om0.pt")
    train_parser.add_argument("--steps", type=int, default=1000, help="Number of additional training steps")
    train_parser.add_argument("--resume", help="Continue from an existing OM-0 checkpoint")
    train_parser.add_argument(
        "--seq-len", type=int, default=None,
        help="Sequence length (default 128 for new training; resume uses the checkpoint value)",
    )
    train_parser.add_argument("--d-model", type=int, default=128)
    train_parser.add_argument("--layers", type=int, default=4)
    train_parser.add_argument("--heads", type=int, default=4)
    train_parser.add_argument("--dropout", type=float, default=0.1)
    train_parser.add_argument("--batch-size", type=int, default=16)
    train_parser.add_argument("--learning-rate", type=float, default=3e-4)
    train_parser.add_argument("--grad-clip", type=float, default=1.0)
    train_parser.add_argument("--eval-every", type=int, default=100)
    train_parser.add_argument("--seed", type=int, default=42)
    train_parser.add_argument("--device", choices=("auto", "cpu", "cuda", "mps"), default="auto")
    train_parser.set_defaults(handler=train)

    generate_parser = commands.add_parser("generate", help="Generate text from a trained OM-0 checkpoint")
    generate_parser.add_argument("--checkpoint", required=True)
    generate_parser.add_argument("--prompt", required=True)
    generate_parser.add_argument("--max-new-tokens", type=int, default=100)
    generate_parser.add_argument("--temperature", type=float, default=0.8)
    generate_parser.add_argument("--top-k", type=int, default=40)
    generate_parser.add_argument("--device", choices=("auto", "cpu", "cuda", "mps"), default="auto")
    generate_parser.set_defaults(handler=generate)

    serve_parser = commands.add_parser("serve", help="Serve a local OpenAI-compatible OM-0 endpoint")
    serve_parser.add_argument("--checkpoint", required=True)
    serve_parser.add_argument("--host-port", type=int, default=8765)
    serve_parser.add_argument("--device", choices=("auto", "cpu", "cuda", "mps"), default="auto")
    serve_parser.set_defaults(handler=serve)
    return parser


def main(argv: list[str] | None = None):
    args = build_parser().parse_args(argv)
    if args.command == "train":
        if args.steps < 1 or args.batch_size < 1 or args.eval_every < 1:
            raise SystemExit("steps, batch-size and eval-every must be positive")
        if (args.seq_len is not None and args.seq_len < 8) or args.grad_clip <= 0 or args.learning_rate <= 0:
            raise SystemExit("sequence length, grad-clip and learning-rate must be positive")
    args.handler(args)


if __name__ == "__main__":
    main()
