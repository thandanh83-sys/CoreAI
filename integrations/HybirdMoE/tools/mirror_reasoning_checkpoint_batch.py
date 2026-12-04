#!/usr/bin/env python3
"""Fetch one pinned DeepSeek-R1 reasoning GGUF and split it for Git LFS limits."""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import tempfile
from pathlib import Path

from huggingface_hub import hf_hub_download

QUANT_REPO = "lmstudio-community/DeepSeek-R1-0528-Qwen3-8B-GGUF"
QUANT_REVISION = "335076f2c9044728bd2d906527150757e03ba35e"
QUANT_FILE = "DeepSeek-R1-0528-Qwen3-8B-Q4_K_M.gguf"
EXPECTED_BYTES = 5_027_782_720
SOURCE_REPO = "deepseek-ai/DeepSeek-R1-0528-Qwen3-8B"
SOURCE_REVISION = "6e8885a6ff5c1dc5201574c8fd700323f23c25fa"
QWEN_REPO = "Qwen/Qwen3-8B"
QWEN_REVISION = "b968826d9c46dd6066d109eabc6255188de91218"
PART_BYTES = 1_700_000_000  # below the 2 GB Git LFS per-file cap for Free/Pro


def copy_hf_file(repo: str, revision: str, filename: str, target: Path) -> None:
    downloaded = Path(hf_hub_download(repo_id=repo, revision=revision, filename=filename))
    shutil.copyfile(downloaded, target)


def split_model(source: Path, destination: Path) -> tuple[list[dict], str]:
    parts: list[dict] = []
    total_hash = hashlib.sha256()
    total_bytes = 0
    part_index = 0

    with source.open("rb") as src:
        while True:
            part_name = f"{QUANT_FILE}.part-{part_index:03d}"
            part_path = destination / part_name
            part_hash = hashlib.sha256()
            part_bytes = 0

            with part_path.open("wb") as out:
                while part_bytes < PART_BYTES:
                    block = src.read(min(16 * 1024 * 1024, PART_BYTES - part_bytes))
                    if not block:
                        break
                    out.write(block)
                    part_hash.update(block)
                    total_hash.update(block)
                    part_bytes += len(block)
                    total_bytes += len(block)

            if part_bytes == 0:
                part_path.unlink(missing_ok=True)
                break
            if part_bytes >= 2_000_000_000:
                raise RuntimeError(f"Part {part_name} exceeds GitHub's 2 GB LFS limit")
            parts.append({
                "path": part_name,
                "bytes": part_bytes,
                "sha256": part_hash.hexdigest(),
            })
            part_index += 1

    if total_bytes != EXPECTED_BYTES:
        raise RuntimeError(f"Wrong model size: expected {EXPECTED_BYTES}, got {total_bytes}")
    return parts, total_hash.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()
    destination = args.output_dir.resolve()
    destination.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="hybirdmoe-r1-") as temp:
        temp_dir = Path(temp)
        model_path = Path(hf_hub_download(
            repo_id=QUANT_REPO,
            revision=QUANT_REVISION,
            filename=QUANT_FILE,
            cache_dir=str(temp_dir / "cache"),
        ))
        if model_path.stat().st_size != EXPECTED_BYTES:
            raise RuntimeError(
                f"Unexpected upstream size {model_path.stat().st_size}; expected {EXPECTED_BYTES}"
            )

        parts, original_sha256 = split_model(model_path, destination)
        copy_hf_file(QUANT_REPO, QUANT_REVISION, "README.md", destination / "README_QUANTIZATION.md")
        copy_hf_file(SOURCE_REPO, SOURCE_REVISION, "README.md", destination / "README_ORIGINAL_MODEL.md")
        copy_hf_file(SOURCE_REPO, SOURCE_REVISION, "LICENSE", destination / "LICENSE_DEEPSEEK.txt")
        copy_hf_file(QWEN_REPO, QWEN_REVISION, "LICENSE", destination / "LICENSE_QWEN3_BASE.txt")

    manifest = {
        "schema_version": 1,
        "model_name": "DeepSeek-R1-0528-Qwen3-8B Q4_K_M",
        "purpose": "First local reasoning checkpoint for HybirdMoE",
        "format": "GGUF",
        "runtime": "llama.cpp",
        "quantization": "Q4_K_M",
        "parameter_count": "8B",
        "context_length_claimed_by_upstream": 131072,
        "quantized_repository": QUANT_REPO,
        "quantized_revision": QUANT_REVISION,
        "source_model_repository": SOURCE_REPO,
        "source_model_revision": SOURCE_REVISION,
        "base_model_repository": QWEN_REPO,
        "base_model_revision": QWEN_REVISION,
        "license_metadata": "MIT (quantized repo and DeepSeek model card); Qwen3 base license notice retained",
        "upstream_file": QUANT_FILE,
        "total_bytes": EXPECTED_BYTES,
        "sha256": original_sha256,
        "part_bytes_limit": PART_BYTES,
        "parts": parts,
        "storage": "Git LFS objects referenced by pointer files in this repository",
        "inference_api_required": False,
        "internet_search_note": "Internet search is a separate agent tool integration, not a model-weight capability.",
        "verification": {
            "downloaded_from_pinned_revision": True,
            "source_size_verified": True,
            "part_sha256_recorded": True,
            "final_reassembly_sha256_expected": True
        }
    }
    (destination / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Checkpoint prepared: {len(parts)} LFS parts, {EXPECTED_BYTES:,} bytes")
    print(f"SHA-256: {original_sha256}")
    for part in parts:
        print(f"{part['path']}: {part['bytes']:,} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
