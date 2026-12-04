#!/usr/bin/env python3
"""Reassemble and verify a HybirdMoE GGUF checkpoint stored as LFS-safe parts."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path


def file_sha256_and_size(path: Path) -> tuple[str, int]:
    digest = hashlib.sha256()
    size = 0
    with path.open("rb") as stream:
        while True:
            block = stream.read(16 * 1024 * 1024)
            if not block:
                break
            digest.update(block)
            size += len(block)
    return digest.hexdigest(), size


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkpoint-dir", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--overwrite", action="store_true")
    args = parser.parse_args()

    folder = args.checkpoint_dir.expanduser().resolve()
    target = args.output.expanduser().resolve()
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))

    if target.exists() and not args.overwrite:
        parser.error(f"{target} already exists; pass --overwrite to replace it")

    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_name(target.name + ".partial")
    whole_digest = hashlib.sha256()
    total_bytes = 0

    try:
        with temporary.open("wb") as output:
            for part in manifest["parts"]:
                part_path = folder / part["path"]
                if not part_path.is_file():
                    raise FileNotFoundError(f"Missing LFS part: {part_path}")
                digest, size = file_sha256_and_size(part_path)
                if size != part["bytes"] or digest != part["sha256"]:
                    raise RuntimeError(f"Part verification failed: {part_path.name}")

                with part_path.open("rb") as source:
                    while True:
                        block = source.read(16 * 1024 * 1024)
                        if not block:
                            break
                        output.write(block)
                        whole_digest.update(block)
                        total_bytes += len(block)

        if total_bytes != manifest["total_bytes"]:
            raise RuntimeError(f"Wrong reconstructed size: {total_bytes}")
        if whole_digest.hexdigest() != manifest["sha256"]:
            raise RuntimeError("Final checkpoint SHA-256 does not match manifest")
        os.replace(temporary, target)
    except Exception:
        temporary.unlink(missing_ok=True)
        raise

    print(f"Verified checkpoint: {target}")
    print(f"Bytes: {total_bytes:,}")
    print(f"SHA-256: {whole_digest.hexdigest()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
