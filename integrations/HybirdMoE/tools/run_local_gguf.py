#!/usr/bin/env python3
"""Run a restored GGUF checkpoint locally with llama-cpp-python.

No hosted inference endpoint is used. The GGUF must already exist on disk.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, required=True, help="Path to a restored .gguf file")
    parser.add_argument("--prompt", required=True, help="User prompt")
    parser.add_argument("--system", default="You are a careful, helpful assistant. State uncertainty clearly.")
    parser.add_argument("--context-size", type=int, default=8192)
    parser.add_argument("--max-tokens", type=int, default=1024)
    parser.add_argument("--temperature", type=float, default=0.6)
    parser.add_argument("--gpu-layers", type=int, default=0, help="0=CPU only; -1=all supported layers")
    parser.add_argument("--threads", type=int, default=None)
    args = parser.parse_args()

    model_path = args.model.expanduser().resolve()
    if not model_path.is_file() or model_path.suffix.lower() != ".gguf":
        parser.error("--model must point to an existing .gguf file")
    if args.context_size < 512 or args.context_size > 262144:
        parser.error("--context-size must be between 512 and 262144")
    if args.max_tokens < 1 or args.max_tokens > 32768:
        parser.error("--max-tokens must be between 1 and 32768")
    if args.temperature < 0 or args.temperature > 2:
        parser.error("--temperature must be between 0 and 2")
    if args.gpu_layers < -1:
        parser.error("--gpu-layers must be -1 or greater")
    if args.threads is not None and args.threads < 1:
        parser.error("--threads must be positive")

    try:
        from llama_cpp import Llama
    except ImportError:
        print(
            "Missing dependency. Install tools/requirements-gguf-inference.txt "
            "in the same Python environment.",
            file=sys.stderr,
        )
        return 2

    try:
        options = {
            "model_path": str(model_path),
            "n_ctx": args.context_size,
            "n_gpu_layers": args.gpu_layers,
            "verbose": False,
        }
        if args.threads is not None:
            options["n_threads"] = args.threads
        model = Llama(**options)
        response = model.create_chat_completion(
            messages=[
                {"role": "system", "content": args.system},
                {"role": "user", "content": args.prompt},
            ],
            temperature=args.temperature,
            max_tokens=args.max_tokens,
        )
        print(response["choices"][0]["message"]["content"] or "")
    except Exception as exc:
        print(f"Local GGUF inference failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
