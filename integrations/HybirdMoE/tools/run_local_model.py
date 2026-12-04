#!/usr/bin/env python3
"""Run a locally stored Hugging Face causal language model with network access disabled."""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path


def main() -> int:
    # Set offline mode before importing Hugging Face libraries.
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    os.environ["HF_DATASETS_OFFLINE"] = "1"

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model-dir", type=Path, required=True, help="Local folder containing config/tokenizer/weights")
    parser.add_argument("--prompt", required=True, help="Text prompt")
    parser.add_argument("--max-new-tokens", type=int, default=256)
    parser.add_argument("--temperature", type=float, default=0.7)
    parser.add_argument("--top-p", type=float, default=0.9)
    args = parser.parse_args()

    model_dir = args.model_dir.expanduser().resolve()
    if not model_dir.is_dir():
        print(f"Local model folder does not exist: {model_dir}", file=sys.stderr)
        return 2
    if args.max_new_tokens < 1 or args.max_new_tokens > 8192:
        parser.error("--max-new-tokens must be from 1 to 8192")
    if args.temperature < 0:
        parser.error("--temperature cannot be negative")
    if not 0 < args.top_p <= 1:
        parser.error("--top-p must be in (0, 1]")

    try:
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer
    except ImportError as exc:
        print("Missing local inference dependencies. Install tools/requirements-local-inference.txt.", file=sys.stderr)
        print(str(exc), file=sys.stderr)
        return 2

    try:
        tokenizer = AutoTokenizer.from_pretrained(
            str(model_dir), local_files_only=True, trust_remote_code=False
        )
        model = AutoModelForCausalLM.from_pretrained(
            str(model_dir),
            local_files_only=True,
            trust_remote_code=False,
            torch_dtype="auto",
            device_map="auto",
        )
    except Exception as exc:
        print("Could not load this checkpoint using the standard offline Transformers loader.", file=sys.stderr)
        print("The model may require an architecture-specific local implementation or extra dependencies.", file=sys.stderr)
        print(str(exc), file=sys.stderr)
        return 2

    if hasattr(tokenizer, "apply_chat_template") and getattr(tokenizer, "chat_template", None):
        token_ids = tokenizer.apply_chat_template(
            [{"role": "user", "content": args.prompt}],
            add_generation_prompt=True,
            return_tensors="pt",
        )
        inputs = {"input_ids": token_ids}
    else:
        inputs = tokenizer(args.prompt, return_tensors="pt")

    input_device = model.get_input_embeddings().weight.device
    inputs = {key: value.to(input_device) for key, value in inputs.items()}
    generation = {
        "max_new_tokens": args.max_new_tokens,
        "pad_token_id": tokenizer.pad_token_id or tokenizer.eos_token_id,
        "eos_token_id": tokenizer.eos_token_id,
    }
    if args.temperature > 0:
        generation.update(do_sample=True, temperature=args.temperature, top_p=args.top_p)
    else:
        generation.update(do_sample=False)

    try:
        with torch.inference_mode():
            output = model.generate(**inputs, **generation)
        prompt_length = inputs["input_ids"].shape[-1]
        answer = tokenizer.decode(output[0, prompt_length:], skip_special_tokens=True)
        print(answer)
    except Exception as exc:
        print(f"Local generation failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
