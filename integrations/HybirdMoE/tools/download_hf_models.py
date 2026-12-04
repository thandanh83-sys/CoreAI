#!/usr/bin/env python3
"""Opt-in downloader for frozen third-party Hugging Face model references."""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "weights" / "text-llm-catalog.json"
DEFAULT_DEST = ROOT / "weights" / "local"
LARGE_MODEL_GB = 20


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(8 * 1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", help="Exact model ID in the frozen reference catalogue")
    parser.add_argument("--list", action="store_true")
    parser.add_argument("--execute", action="store_true", help="Download; default is dry-run")
    parser.add_argument("--allow-large", action="store_true")
    parser.add_argument("--destination", type=Path, default=DEFAULT_DEST)
    args = parser.parse_args()

    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    models = catalog.get("models", [])
    if args.list:
        for item in models:
            size = item.get("snapshot_size_bytes") or item.get("snapshot_size_bytes_estimate")
            label = f"{size / 1_000_000_000:.2f} GB" if size else "size unknown"
            print(f'{item["id"]}\t{item.get("purpose", "unclassified")}\t{label}')
        return 0
    if not args.model:
        parser.error("Specify --model or use --list")

    matches = [item for item in models if item.get("id") == args.model]
    if len(matches) != 1:
        parser.error("Model ID is not in the frozen third-party catalogue")
    item = matches[0]
    revision = item.get("revision")
    patterns = item.get("allow_patterns")
    size = item.get("snapshot_size_bytes") or item.get("snapshot_size_bytes_estimate")
    if not revision or item.get("revision_pinned") is False or not patterns or not size:
        print("Refusing: exact revision, file allowlist, or size metadata is missing.", file=sys.stderr)
        return 2

    destination = args.destination.expanduser().resolve() / item.get("purpose", "unclassified") / args.model.replace("/", "--")
    target = destination.parent if destination.parent.exists() else ROOT
    free = shutil.disk_usage(target).free
    required = int(int(size) * 1.15)
    size_gb = int(size) / 1_000_000_000
    print("Third-party reference:", args.model)
    print("Source:", item.get("url"))
    print("Pinned revision:", revision)
    print("Destination:", destination)
    print(f"Snapshot estimate: {size_gb:.2f} GB")
    if size_gb > LARGE_MODEL_GB and not args.allow_large:
        print(f"Refusing model above {LARGE_MODEL_GB} GB without --allow-large.", file=sys.stderr)
        return 2
    if free < required:
        print("Insufficient free space for snapshot estimate plus 15% margin.", file=sys.stderr)
        return 2
    if not args.execute:
        print("DRY RUN: nothing downloaded. Add --execute to proceed.")
        return 0

    try:
        from huggingface_hub import HfApi, snapshot_download
    except ImportError:
        print("Install huggingface_hub before downloading.", file=sys.stderr)
        return 2
    info = HfApi().model_info(args.model, revision=revision, files_metadata=True)
    if info.sha != revision:
        raise RuntimeError(f"Hub resolved {info.sha}, expected pinned revision {revision}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    snapshot_download(repo_id=args.model, revision=info.sha, local_dir=str(destination), allow_patterns=patterns)

    files = []
    for path in sorted(p for p in destination.rglob("*") if p.is_file() and ".cache" not in p.parts):
        files.append({
            "path": path.relative_to(destination).as_posix(),
            "size_bytes": path.stat().st_size,
            "sha256": sha256_file(path),
        })
    receipt = {
        "ownership": "third-party-reference",
        "model_id": args.model,
        "purpose": item.get("purpose"),
        "source_url": item.get("url"),
        "hub_commit": info.sha,
        "retrieved_at_utc": datetime.now(timezone.utc).isoformat(),
        "file_count": len(files),
        "total_bytes": sum(row["size_bytes"] for row in files),
        "files": files,
        "uploaded_to_github": False,
    }
    receipt_path = destination / "download-receipt.json"
    receipt_path.write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8")
    print("Downloaded files:", len(files))
    print("Local SHA-256 receipt:", receipt_path)
    print("No model binaries were uploaded to GitHub.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
