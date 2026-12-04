"""Generate text from a locally trained HybirdMoE checkpoint."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import torch

from .model import HybirdMoEForCausalLM, ModelConfig


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkpoint", type=Path, required=True)
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--max-new-tokens", type=int, default=128)
    parser.add_argument("--temperature", type=float, default=0.8)
    parser.add_argument("--top-k", type=int, default=40)
    parser.add_argument("--device", default="auto")
    args = parser.parse_args()

    if args.max_new_tokens < 1:
        parser.error("--max-new-tokens must be positive")
    device = torch.device(
        "cuda" if args.device == "auto" and torch.cuda.is_available()
        else "cpu" if args.device == "auto" else args.device
    )
    checkpoint = torch.load(args.checkpoint, map_location=device, weights_only=True)
    if checkpoint.get("model_type") != "hybird_moe_decoder":
        parser.error("Checkpoint is not a HybirdMoE model checkpoint")
    config = ModelConfig.from_dict(checkpoint["config"])
    model = HybirdMoEForCausalLM(config).to(device)
    model.load_state_dict(checkpoint["model"])
    prompt_ids = torch.tensor(
        [[256, *args.prompt.encode("utf-8")]], dtype=torch.long, device=device
    )
    generated = model.generate(
        prompt_ids, max_new_tokens=args.max_new_tokens,
        temperature=args.temperature, top_k=args.top_k,
    )[0].tolist()
    payload = bytes(token for token in generated if 0 <= token < 256)
    print(payload.decode("utf-8", errors="replace"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
