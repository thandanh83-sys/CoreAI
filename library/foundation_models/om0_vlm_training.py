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

def train(*args, **kwargs):
    error = RuntimeError("Image model training and inference are frozen in the current OpenMind text-only runtime.")
    error.code = "MEDIA_CAPABILITIES_FROZEN"
    raise error

def load_vlm(*args, **kwargs):
    error = RuntimeError("Image model training and inference are frozen in the current OpenMind text-only runtime.")
    error.code = "MEDIA_CAPABILITIES_FROZEN"
    raise error

