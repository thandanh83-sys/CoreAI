#!/usr/bin/env python3
"""Mirror the pinned Qwen3-4B tool-use/instruction model in LFS-safe chunks."""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import tempfile
from pathlib import Path

from huggingface_hub import hf_hub_download

QUANT_REPO = "unsloth/Qwen3-4B-Instruct-2507-GGUF"
QUANT_REVISION = "a06e946bb6b655725eafa393f4a9745d460374c9"
QUANT_FILE = "Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
EXPECTED_BYTES = 2_497_281_120
SOURCE_REPO = "Qwen/Qwen3-4B-Instruct-2507"
SOURCE_REVISION = "cdbee75f17c01a7cc42f958dc650907174af0554"
PART_BYTES = 1_400_000_000


def copy_hf_file(repo: str, revision: str, filename: str, target: Path) -> None:
    cached = Path(hf_hub_download(repo_id=repo, revision=revision, filename=filename))
    shutil.copyfile(cached, target)


def split_file(source: Path, destination: Path) -> tuple[list[dict], str]:
    parts: list[dict] = []
    whole = hashlib.sha256()
    total = 0
    index = 0

    with source.open("rb") as src:
        while True:
            part_name = f"{QUANT_FILE}.part-{index:03d}"
            target = destination / part_name
            part_hash = hashlib.sha256()
            size = 0
            with target.open("wb") as out:
                while size < PART_BYTES:
                    block = src.read(min(16 * 1024 * 1024, PART_BYTES - size))
                    if not block:
                        break
                    out.write(block)
                    part_hash.update(block)
                    whole.update(block)
                    size += len(block)
                    total += len(block)

            if not size:
                target.unlink(missing_ok=True)
                break
            if size >= 2_000_000_000:
                raise RuntimeError(f"Part exceeds 2 GB: {part_name}")
            parts.append({"path": part_name, "bytes": size, "sha256": part_hash.hexdigest()})
            index += 1

    if total != EXPECTED_BYTES:
        raise RuntimeError(f"Unexpected checkpoint size: expected {EXPECTED_BYTES}, got {total}")
    return parts, whole.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()
    output = args.output_dir.resolve()
    output.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="hybirdmoe-qwen3-") as temp:
        checkpoint = Path(hf_hub_download(
            repo_id=QUANT_REPO,
            revision=QUANT_REVISION,
            filename=QUANT_FILE,
            cache_dir=str(Path(temp) / "cache"),
        ))
        if checkpoint.stat().st_size != EXPECTED_BYTES:
            raise RuntimeError("Upstream checkpoint file size does not match the pinned inventory")
        parts, sha256 = split_file(checkpoint, output)
        copy_hf_file(QUANT_REPO, QUANT_REVISION, "README.md", output / "README_QUANTIZATION.md")
        copy_hf_file(SOURCE_REPO, SOURCE_REVISION, "README.md", output / "README_ORIGINAL_MODEL.md")
        copy_hf_file(SOURCE_REPO, SOURCE_REVISION, "LICENSE", output / "LICENSE_APACHE_2.0.txt")

    manifest = {
        "schema_version": 1,
        "model_name": "Qwen3-4B-Instruct-2507 Q4_K_M",
        "role": "instruction-following, tool-call routing, coding and general agent controller",
        "format": "GGUF",
        "runtime": "llama.cpp",
        "quantization": "Q4_K_M",
        "parameters": 4_000_000_000,
        "native_context_length": 262144,
        "thinking_mode": "non-thinking-only; use the DeepSeek-R1 checkpoint for explicit reasoning tasks",
        "tool_calling": "Qwen-Agent; MCP tools can be connected by the agent runtime",
        "internet_search": "not embedded; connect a web-search tool to the agent runtime",
        "quantized_repository": QUANT_REPO,
        "quantized_revision": QUANT_REVISION,
        "original_repository": SOURCE_REPO,
        "original_revision": SOURCE_REVISION,
        "license": "Apache-2.0",
        "upstream_file": QUANT_FILE,
        "total_bytes": EXPECTED_BYTES,
        "sha256": sha256,
        "part_bytes_limit": PART_BYTES,
        "parts": parts,
        "storage": "Git LFS objects referenced by pointer files in this repository",
        "hosted_inference_api_required": False,
        "verification": {
            "downloaded_from_pinned_revision": True,
            "source_size_verified": True,
            "part_sha256_recorded": True,
            "final_reassembly_sha256_expected": True
        }
    }
    (output / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    print(f"Prepared {len(parts)} LFS-safe parts: {total_bytes(EXPECTED_BYTES)}")
    print(f"SHA-256: {sha256}")
    for part in parts:
        print(f"{part['path']}: {part['bytes']:,} bytes")
    return 0


def total_bytes(value: int) -> str:
    return f"{value:,} bytes ({value / 1_000_000_000:.3f} GB)"


if __name__ == "__main__":
    raise SystemExit(main())
