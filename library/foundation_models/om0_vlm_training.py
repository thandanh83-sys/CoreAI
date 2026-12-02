#!/usr/bin/env python3
"""Local, reviewed image/text dataset and training pipeline for OpenMind VLM."""
from __future__ import annotations
import json
from pathlib import Path
if __package__:
    from .om0_model import ByteTokenizer, ModelConfig, torch
    from .om0_training import _choose_device
    from .om0_vlm import OpenMindVLM, VLMConfig, VLM_CHECKPOINT_SCHEMA_VERSION, VLM_MODEL_ID
else:
    from om0_model import ByteTokenizer, ModelConfig, torch
    from om0_training import _choose_device
    from om0_vlm import OpenMindVLM, VLMConfig, VLM_CHECKPOINT_SCHEMA_VERSION, VLM_MODEL_ID

def load_manifest(manifest_path, image_root=None):
    path = Path(manifest_path).expanduser().resolve()
    root = Path(image_root).expanduser().resolve() if image_root else path.parent
    if not path.is_file():
        raise FileNotFoundError("VLM manifest does not exist: " + str(path))
    records = []
    with path.open(encoding="utf-8") as handle:
        for number, line in enumerate(handle, 1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError as error:
                raise ValueError(f"{path}:{number}: invalid JSON") from error
            if not isinstance(row, dict):
                raise ValueError(f"{path}:{number}: each row must be an object")
            if row.get("review_status") != "approved":
                continue
            required = ("reviewed_by", "license", "image", "prompt", "response")
            if any(not isinstance(row.get(key), str) or not row[key].strip() for key in required):
                raise ValueError(f"{path}:{number}: approved rows require reviewer, license, image, prompt and response")
            image = (root / row["image"]).resolve()
            if image != root and root not in image.parents:
                raise ValueError(f"{path}:{number}: image path escapes dataset root")
            if not image.is_file():
                raise FileNotFoundError(f"{path}:{number}: image file does not exist")
            split = row.get("split", "train")
            if split not in ("train", "validation"):
                raise ValueError(f"{path}:{number}: split must be train or validation")
            records.append({"image_path": image, "prompt": row["prompt"].strip(),
                            "response": row["response"].strip(), "split": split})
    if not records or not any(r["split"] == "train" for r in records) or not any(r["split"] == "validation" for r in records):
        raise ValueError("manifest needs approved train and validation examples")
    return records

if torch is not None:
    class ImageTextDataset(torch.utils.data.Dataset):
        def __init__(self, records, image_size):
            self.records, self.image_size = records, image_size
            self.tokenizer = ByteTokenizer()
        def __len__(self):
            return len(self.records)
        def __getitem__(self, index):
            try:
                from PIL import Image
            except ImportError as error:
                raise RuntimeError("Pillow is required: pip install pillow") from error
            row = self.records[index]
            with Image.open(row["image_path"]) as source:
                image = source.convert("RGB").resize((self.image_size, self.image_size))
                pixels = torch.frombuffer(bytearray(image.tobytes()), dtype=torch.uint8)
                pixels = pixels.reshape(self.image_size, self.image_size, 3).permute(2, 0, 1).float() / 127.5 - 1.0
            text = f"User: {row['prompt']}\nAssistant: {row['response']}\n"
            return pixels, torch.tensor(self.tokenizer.encode(text), dtype=torch.long)

    def collate_image_text(batch):
        images, sequences = zip(*batch)
        length = max(len(sequence) for sequence in sequences) - 1
        if length < 1:
            raise ValueError("training text must contain at least two tokens")
        inputs = torch.full((len(batch), length), ByteTokenizer.PAD_ID, dtype=torch.long)
        targets = torch.full_like(inputs, ByteTokenizer.PAD_ID)
        for i, sequence in enumerate(sequences):
            inputs[i, :len(sequence)-1] = sequence[:-1]
            targets[i, :len(sequence)-1] = sequence[1:]
        return torch.stack(images), inputs, targets
else:
    class ImageTextDataset:
        def __init__(self, *args, **kwargs):
            raise RuntimeError("PyTorch is required for OpenMind VLM")
    def collate_image_text(batch):
        raise RuntimeError("PyTorch is required for OpenMind VLM")

def train(args):
    if torch is None:
        raise RuntimeError("PyTorch is required for OpenMind VLM")
    from torch.utils.data import DataLoader
    records = load_manifest(args.manifest, args.image_root)
    config = VLMConfig(
        decoder=ModelConfig(max_seq_len=args.context, d_model=args.d_model,
                            n_layers=args.layers, n_heads=args.heads, n_kv_heads=args.kv_heads,
                            position_embedding_type="rotary", dropout=args.dropout),
        image_size=args.image_size, patch_size=args.patch_size, vision_width=args.vision_width,
        vision_layers=args.vision_layers, vision_heads=args.vision_heads).validate()
    train_set = ImageTextDataset([r for r in records if r["split"] == "train"], config.image_size)
    val_set = ImageTextDataset([r for r in records if r["split"] == "validation"], config.image_size)
    train_loader = DataLoader(train_set, batch_size=args.batch_size, shuffle=True, collate_fn=collate_image_text)
    val_loader = DataLoader(val_set, batch_size=args.batch_size, shuffle=False, collate_fn=collate_image_text)
    device = _choose_device(args.device)
    torch.manual_seed(args.seed)
    model = OpenMindVLM(config).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
    best = float("inf")
    step = 0
    while step < args.steps:
        for pixels, inputs, targets in train_loader:
            model.train()
            pixels, inputs, targets = pixels.to(device), inputs.to(device), targets.to(device)
            optimizer.zero_grad(set_to_none=True)
            _, loss = model(pixels, inputs, targets)
            if loss is None or not torch.isfinite(loss):
                raise RuntimeError("VLM produced non-finite training loss")
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), args.grad_clip)
            optimizer.step()
            step += 1
            if step % args.eval_every == 0 or step == args.steps:
                model.eval()
                values = []
                with torch.no_grad():
                    for vp, vi, vt in val_loader:
                        _, value = model(vp.to(device), vi.to(device), vt.to(device))
                        if value is not None and torch.isfinite(value):
                            values.append(float(value.item()))
                if not values:
                    raise RuntimeError("VLM validation produced no finite loss")
                score = sum(values) / len(values)
                if score < best:
                    best = score
                    output = Path(args.output).expanduser()
                    output.parent.mkdir(parents=True, exist_ok=True)
                    torch.save({"schema_version": VLM_CHECKPOINT_SCHEMA_VERSION,
                                "model_id": VLM_MODEL_ID, "model_config": config.to_dict(),
                                "state_dict": model.state_dict(),
                                "training": {"steps": step, "validation_loss": score,
                                             "train_examples": len(train_set),
                                             "validation_examples": len(val_set)}}, output)
            if step >= args.steps:
                break
    return {"ok": True, "model_id": VLM_MODEL_ID, "checkpoint": str(Path(args.output).expanduser()),
            "steps": step, "best_validation_loss": best, "device": str(device),
            "train_examples": len(train_set), "validation_examples": len(val_set)}

def load_vlm(checkpoint_path, device):
    if torch is None:
        raise RuntimeError("PyTorch is required for OpenMind VLM")
    path = Path(checkpoint_path).expanduser()
    if not path.is_file():
        raise FileNotFoundError("VLM checkpoint does not exist: " + str(path))
    checkpoint = torch.load(path, map_location=device, weights_only=True)
    if not isinstance(checkpoint, dict) or checkpoint.get("schema_version") != VLM_CHECKPOINT_SCHEMA_VERSION:
        raise ValueError("unsupported or invalid VLM checkpoint")
    if checkpoint.get("model_id") != VLM_MODEL_ID:
        raise ValueError("VLM checkpoint model identity mismatch")
    config = VLMConfig.from_dict(checkpoint.get("model_config"))
    model = OpenMindVLM(config).to(device)
    model.load_state_dict(checkpoint["state_dict"], strict=True)
    model.eval()
    return model, checkpoint
