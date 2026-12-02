#!/usr/bin/env python3
"""CLI for training and running the native OpenMind VLM."""
from __future__ import annotations
import argparse
import json
from pathlib import Path
if __package__:
    from .om0_model import ByteTokenizer, ModelConfig, torch
    from .om0_training import _choose_device
    from .om0_vlm import VLMConfig
    from .om0_vlm_training import train, load_vlm
else:
    from om0_model import ByteTokenizer, ModelConfig, torch
    from om0_training import _choose_device
    from om0_vlm import VLMConfig
    from om0_vlm_training import train, load_vlm

def build_parser():
    parser = argparse.ArgumentParser(description="OpenMind Vision-Language Model")
    commands = parser.add_subparsers(dest="command", required=True)
    p = commands.add_parser("train")
    p.add_argument("--manifest", required=True)
    p.add_argument("--image-root")
    p.add_argument("--output", default="artifacts/openmind-vlm.pt")
    p.add_argument("--steps", type=int, default=1000)
    p.add_argument("--image-size", type=int, default=224)
    p.add_argument("--patch-size", type=int, default=16)
    p.add_argument("--vision-width", type=int, default=128)
    p.add_argument("--vision-layers", type=int, default=4)
    p.add_argument("--vision-heads", type=int, default=4)
    p.add_argument("--context", type=int, default=512)
    p.add_argument("--d-model", type=int, default=128)
    p.add_argument("--layers", type=int, default=4)
    p.add_argument("--heads", type=int, default=4)
    p.add_argument("--kv-heads", type=int, default=2)
    p.add_argument("--dropout", type=float, default=0.1)
    p.add_argument("--batch-size", type=int, default=4)
    p.add_argument("--learning-rate", type=float, default=2e-4)
    p.add_argument("--grad-clip", type=float, default=1.0)
    p.add_argument("--eval-every", type=int, default=25)
    p.add_argument("--seed", type=int, default=42)
    p.add_argument("--device", choices=("auto", "cpu", "cuda", "mps"), default="auto")
    p.set_defaults(handler=train)
    status = commands.add_parser("status")
    status.add_argument("--checkpoint", default="artifacts/openmind-vlm.pt")
    status.add_argument("--device", choices=("auto", "cpu", "cuda", "mps"), default="auto")
    status.set_defaults(handler=_status)
    gen = commands.add_parser("generate")
    gen.add_argument("--checkpoint", required=True)
    gen.add_argument("--image", required=True)
    gen.add_argument("--prompt", required=True)
    gen.add_argument("--max-new-tokens", type=int, default=128)
    gen.add_argument("--temperature", type=float, default=0.0)
    gen.add_argument("--top-k", type=int, default=40)
    gen.add_argument("--device", choices=("auto", "cpu", "cuda", "mps"), default="auto")
    gen.set_defaults(handler=_generate)
    return parser

def _status(args):
    device = _choose_device(args.device)
    _, checkpoint = load_vlm(args.checkpoint, device)
    result = {"ok": True, "status": "ready", "model_id": checkpoint["model_id"],
              "checkpoint": str(Path(args.checkpoint).resolve()), "training": checkpoint.get("training", {})}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return result

def _generate(args):
    try:
        from PIL import Image
    except ImportError as error:
        raise RuntimeError("Pillow is required: pip install pillow") from error
    device = _choose_device(args.device)
    model, _ = load_vlm(args.checkpoint, device)
    size = model.config.image_size
    with Image.open(args.image) as source:
        image = source.convert("RGB").resize((size, size))
        pixels = torch.frombuffer(bytearray(image.tobytes()), dtype=torch.uint8)
        pixels = pixels.reshape(size, size, 3).permute(2, 0, 1).float().div(127.5).sub(1).unsqueeze(0).to(device)
    prompt = ByteTokenizer().encode("User: " + args.prompt + "\nAssistant:", add_eos=False)
    ids = torch.tensor([prompt], dtype=torch.long, device=device)
    output = model.generate(pixels, ids, max_new_tokens=args.max_new_tokens,
                            temperature=args.temperature, top_k=args.top_k)
    print(ByteTokenizer().decode(output[0, len(prompt):].tolist()))
    return output

def main(argv=None):
    args = build_parser().parse_args(argv)
    if args.command == "train":
        if min(args.steps, args.image_size, args.patch_size, args.context, args.d_model,
               args.layers, args.heads, args.kv_heads, args.batch_size, args.eval_every) < 1:
            raise SystemExit("training dimensions and counts must be positive")
        if args.learning_rate <= 0 or args.grad_clip <= 0 or not 0 <= args.dropout < 1:
            raise SystemExit("learning rate and grad clip must be positive; dropout must be in [0,1)")
        result = args.handler(args)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return result
    if args.command == "status":
        return args.handler(args)
    if min(args.max_new_tokens, args.temperature, args.top_k) < 0:
        raise SystemExit("generation parameters must be non-negative")
    return args.handler(args)

if __name__ == "__main__":
    main()
