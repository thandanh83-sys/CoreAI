#!/usr/bin/env python3
"""Train the original HybirdMoE sparse-MoE decoder from scratch on local text."""
from __future__ import annotations

import argparse
import json
import math
import random
from pathlib import Path
from typing import Any

import torch
from torch import Tensor
from torch.nn import functional as F
from torch.utils.data import DataLoader, Dataset

try:
    from .model import HybirdMoEForCausalLM, ModelConfig
except ImportError:  # Support direct execution as `python core/train.py`.
    from model import HybirdMoEForCausalLM, ModelConfig

BOS_ID = 256
EOS_ID = 257


def read_corpus(path: Path) -> str:
    if not path.is_file():
        raise FileNotFoundError(f"Training corpus does not exist: {path}")
    if path.suffix.lower() == ".jsonl":
        chunks: list[str] = []
        with path.open("r", encoding="utf-8") as handle:
            for line_number, line in enumerate(handle, start=1):
                if not line.strip():
                    continue
                try:
                    row = json.loads(line)
                except json.JSONDecodeError as exc:
                    raise ValueError(f"Invalid JSON on line {line_number}: {exc}") from exc
                if isinstance(row, dict):
                    for key in ("text", "content", "prompt", "completion"):
                        value = row.get(key)
                        if isinstance(value, str) and value.strip():
                            chunks.append(value.strip())
                elif isinstance(row, str) and row.strip():
                    chunks.append(row.strip())
        return "\n\n".join(chunks)
    return path.read_text(encoding="utf-8")


def encode_bytes(text: str) -> Tensor:
    values = [BOS_ID, *text.encode("utf-8"), EOS_ID]
    return torch.tensor(values, dtype=torch.long)


class TokenWindowDataset(Dataset[tuple[Tensor, Tensor]]):
    def __init__(self, token_ids: Tensor, sequence_length: int, stride: int | None = None) -> None:
        self.token_ids = token_ids
        self.sequence_length = sequence_length
        self.stride = stride or sequence_length
        self.starts = list(range(0, max(0, len(token_ids) - sequence_length), self.stride))

    def __len__(self) -> int:
        return len(self.starts)

    def __getitem__(self, index: int) -> tuple[Tensor, Tensor]:
        start = self.starts[index]
        window = self.token_ids[start : start + self.sequence_length + 1]
        return window[:-1], window[1:]


def evaluate(model: HybirdMoEForCausalLM, loader: DataLoader, device: torch.device) -> float:
    model.eval()
    losses: list[float] = []
    with torch.inference_mode():
        for input_ids, targets in loader:
            input_ids = input_ids.to(device)
            targets = targets.to(device)
            logits, aux_loss = model(input_ids)
            lm_loss = F.cross_entropy(logits.reshape(-1, logits.size(-1)), targets.reshape(-1))
            total = lm_loss + model.config.router_aux_loss_coef * aux_loss
            losses.append(float(total.item()))
    model.train()
    return sum(losses) / max(1, len(losses))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, required=True, help="UTF-8 .txt, .md or supported .jsonl corpus")
    parser.add_argument("--config", type=Path, default=Path(__file__).with_name("config.json"))
    parser.add_argument("--output", type=Path, default=Path("runs/hybirdmoe-small"))
    parser.add_argument("--epochs", type=int, default=1)
    parser.add_argument("--max-steps", type=int, default=0, help="0 means no step limit")
    parser.add_argument("--batch-size", type=int, default=2)
    parser.add_argument("--gradient-accumulation", type=int, default=4)
    parser.add_argument("--learning-rate", type=float, default=3e-4)
    parser.add_argument("--weight-decay", type=float, default=0.1)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--device", default="auto", help="auto, cpu, cuda or a valid torch device")
    parser.add_argument("--resume", type=Path, help="Resume from a HybirdMoE checkpoint")
    args = parser.parse_args()

    if args.epochs < 1 or args.batch_size < 1 or args.gradient_accumulation < 1:
        parser.error("epochs, batch-size and gradient-accumulation must be positive")
    if args.learning_rate <= 0 or args.weight_decay < 0:
        parser.error("learning-rate must be positive and weight-decay cannot be negative")

    random.seed(args.seed)
    torch.manual_seed(args.seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(args.seed)

    config_values: dict[str, Any] = json.loads(args.config.read_text(encoding="utf-8"))
    config = ModelConfig.from_dict(config_values)
    corpus = read_corpus(args.data)
    if not corpus.strip():
        parser.error("The supplied corpus contains no usable text")
    tokens = encode_bytes(corpus)
    if len(tokens) < config.max_seq_len + 2:
        parser.error(
            f"Corpus has {len(tokens)} tokens; at least {config.max_seq_len + 2} are needed "
            "for one next-token training window. Use a smaller max_seq_len or more text."
        )

    if len(tokens) >= 2 * (config.max_seq_len + 1):
        split_at = max(config.max_seq_len + 1, int(len(tokens) * 0.98))
        split_at = min(split_at, len(tokens) - config.max_seq_len - 1)
        train_tokens, val_tokens = tokens[:split_at], tokens[split_at:]
    else:
        # Small smoke-test corpora can train without a separate validation window.
        train_tokens, val_tokens = tokens, torch.empty(0, dtype=torch.long)
    train_data = TokenWindowDataset(train_tokens, config.max_seq_len)
    val_data = TokenWindowDataset(val_tokens, config.max_seq_len) if len(val_tokens) else None
    if not len(train_data):
        parser.error("Training text is too short for the configured sequence length")

    train_loader = DataLoader(train_data, batch_size=args.batch_size, shuffle=True, drop_last=False)
    val_loader = (
        DataLoader(val_data, batch_size=args.batch_size, shuffle=False)
        if val_data is not None and len(val_data)
        else None
    )
    if args.device == "auto":
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    else:
        device = torch.device(args.device)
    if device.type == "cuda" and not torch.cuda.is_available():
        parser.error("CUDA was selected but is not available in this PyTorch environment")

    model = HybirdMoEForCausalLM(config).to(device)
    optimizer = torch.optim.AdamW(
        model.parameters(), lr=args.learning_rate, weight_decay=args.weight_decay
    )
    start_step = 0
    if args.resume:
        checkpoint = torch.load(args.resume, map_location=device, weights_only=True)
        if checkpoint.get("model_type") != "hybird_moe_decoder":
            parser.error("The checkpoint is not a HybirdMoE decoder checkpoint")
        if checkpoint.get("config") != config.to_dict():
            parser.error("Checkpoint architecture does not match the selected config")
        model.load_state_dict(checkpoint["model"])
        if "optimizer" in checkpoint:
            optimizer.load_state_dict(checkpoint["optimizer"])
        start_step = int(checkpoint.get("step", 0))

    args.output.mkdir(parents=True, exist_ok=True)
    model.train()
    global_step = start_step
    optimizer.zero_grad(set_to_none=True)
    batches_per_group = args.gradient_accumulation

    for epoch in range(args.epochs):
        for batch_index, (input_ids, targets) in enumerate(train_loader):
            group_start = (batch_index // batches_per_group) * batches_per_group
            group_size = min(batches_per_group, len(train_loader) - group_start)
            input_ids = input_ids.to(device)
            targets = targets.to(device)
            logits, aux_loss = model(input_ids)
            lm_loss = F.cross_entropy(logits.reshape(-1, logits.size(-1)), targets.reshape(-1))
            total_loss = lm_loss + config.router_aux_loss_coef * aux_loss
            (total_loss / group_size).backward()

            end_of_group = (batch_index + 1) % batches_per_group == 0 or batch_index + 1 == len(train_loader)
            if end_of_group:
                torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
                optimizer.step()
                optimizer.zero_grad(set_to_none=True)
                global_step += 1
                print(
                    f"epoch={epoch + 1} step={global_step} "
                    f"loss={lm_loss.item():.4f} router_aux={aux_loss.item():.4f}"
                )
                if global_step % 100 == 0:
                    checkpoint_path = args.output / "checkpoint.pt"
                    torch.save(
                        {
                            "model_type": "hybird_moe_decoder",
                            "model": model.state_dict(),
                            "optimizer": optimizer.state_dict(),
                            "config": config.to_dict(),
                            "step": global_step,
                            "tokenizer": "utf8-byte-v1",
                        },
                        checkpoint_path,
                    )
                if args.max_steps and global_step >= args.max_steps:
                    break
        if args.max_steps and global_step >= args.max_steps:
            break

    val_loss = evaluate(model, val_loader, device) if val_loader is not None else math.nan
    final_path = args.output / "final.pt"
    torch.save(
        {
            "model_type": "hybird_moe_decoder",
            "model": model.state_dict(),
            "config": config.to_dict(),
            "step": global_step,
            "validation_loss": val_loss,
            "tokenizer": "utf8-byte-v1",
            "training_data": str(args.data.resolve()),
        },
        final_path,
    )
    print(f"saved={final_path}")
    if not math.isnan(val_loss):
        print(f"validation_loss={val_loss:.4f}")
    print("Training produced a local checkpoint; no weights were uploaded to GitHub.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
