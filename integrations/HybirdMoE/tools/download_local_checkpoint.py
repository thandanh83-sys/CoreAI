#!/usr/bin/env python3
"""Download a pinned model snapshot for local, offline inference.

This uses the Hugging Face Hub only as a one-time file transport. It does not
call hosted inference APIs. After download, inference can run with network
access disabled using tools/run_local_model.py.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from huggingface_hub import snapshot_download


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(8 * 1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-id", required=True, help="Exact model repository ID")
    parser.add_argument("--revision", required=True, help="Pinned commit SHA; floating branches are rejected")
    parser.add_argument("--output", type=Path, required=True, help="Local checkpoint directory")
    args = parser.parse_args()

    if len(args.revision) != 40 or any(c not in "0123456789abcdef" for c in args.revision.lower()):
        parser.error("--revision must be a full 40-character commit SHA")

    target = args.output.expanduser().resolve()
    target.mkdir(parents=True, exist_ok=True)
    snapshot = Path(snapshot_download(
        repo_id=args.repo_id,
        revision=args.revision,
        local_dir=str(target),
    ))
    files = sorted(p for p in snapshot.rglob("*") if p.is_file() and ".cache" not in p.parts)
    if not files:
        raise SystemExit("Download returned no files.")
    inventory = []
    for file in files:
        inventory.append({
            "path": file.relative_to(snapshot).as_posix(),
            "bytes": file.stat().st_size,
            "sha256": sha256(file),
        })
    report = {
        "repo_id": args.repo_id,
        "revision": args.revision,
        "file_count": len(inventory),
        "total_bytes": sum(item["bytes"] for item in inventory),
        "files": inventory,
    }
    (target / "HYBIRDMOE_CHECKPOINT_SHA256.json").write_text(
        json.dumps(report, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Downloaded {len(files)} files ({report['total_bytes']} bytes) to {target}")
    print("SHA-256 inventory written. Check the model and base-model licenses before redistribution.")
    print("This is a local download, not proof that the checkpoint has been uploaded to GitHub.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
