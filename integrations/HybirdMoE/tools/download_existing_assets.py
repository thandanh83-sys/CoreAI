#!/usr/bin/env python3
"""Download only the model/dataset entries already pinned in HybirdMoE catalogs.

This is a one-time asset transfer tool, not an inference API. After download,
use tools/run_local_model.py with offline flags. Large assets stay outside Git.
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
MODEL_CATALOG = ROOT / "weights" / "text-llm-catalog.json"
DATASET_CATALOG = ROOT / "datasets" / "text-llm-catalog.json"


def load_items(path: Path, key: str) -> list[dict[str, Any]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    return data.get(key, [])


def item_size(item: dict[str, Any], kind: str) -> int:
    if kind == "model":
        return int(item.get("snapshot_size_bytes") or item.get("snapshot_size_bytes_estimate") or 0)
    info = item.get("file_tree_inspection", {})
    return int(info.get("total_bytes") or info.get("lower_bound_bytes") or 0)


def safe_name(value: str) -> str:
    return value.replace("/", "--").replace("\\", "--")


def make_destination(root: Path, kind: str, item: dict[str, Any]) -> Path:
    folder = "models" if kind == "model" else "datasets"
    return root / folder / str(item.get("purpose", "unclassified")) / safe_name(str(item["id"]))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    selection = parser.add_mutually_exclusive_group()
    selection.add_argument("--all", action="store_true", help="Select all 20 models and all 6 datasets already catalogued")
    selection.add_argument("--models", action="store_true", help="Select all catalogued models")
    selection.add_argument("--datasets", action="store_true", help="Select all catalogued datasets")
    parser.add_argument("--model-id", action="append", default=[], help="Exact existing model ID; repeatable")
    parser.add_argument("--dataset-id", action="append", default=[], help="Exact existing dataset ID; repeatable")
    parser.add_argument("--destination", type=Path, default=ROOT / "local-assets")
    parser.add_argument("--reserve-percent", type=float, default=15.0)
    parser.add_argument("--execute", action="store_true", help="Actually transfer files; default is a dry run")
    parser.add_argument("--accept-terms", action="store_true",
                        help="Confirm that you reviewed and will follow every selected model/dataset license and source term")
    args = parser.parse_args()

    if not (args.all or args.models or args.datasets or args.model_id or args.dataset_id):
        parser.error("Select --all, --models, --datasets, or one or more exact IDs.")

    models = load_items(MODEL_CATALOG, "models")
    datasets = load_items(DATASET_CATALOG, "datasets")
    if args.all:
        selected = [("model", item) for item in models] + [("dataset", item) for item in datasets]
    elif args.models:
        selected = [("model", item) for item in models]
    elif args.datasets:
        selected = [("dataset", item) for item in datasets]
    else:
        selected = []

    if args.model_id:
        by_id = {item["id"]: item for item in models}
        missing = set(args.model_id) - set(by_id)
        if missing:
            parser.error("Model ID not in the frozen repository catalog: " + ", ".join(sorted(missing)))
        selected.extend(("model", by_id[item_id]) for item_id in args.model_id)
    if args.dataset_id:
        by_id = {item["id"]: item for item in datasets}
        missing = set(args.dataset_id) - set(by_id)
        if missing:
            parser.error("Dataset ID not in the frozen repository catalog: " + ", ".join(sorted(missing)))
        selected.extend(("dataset", by_id[item_id]) for item_id in args.dataset_id)

    unique: list[tuple[str, dict[str, Any]]] = []
    seen: set[tuple[str, str]] = set()
    for kind, item in selected:
        key = (kind, item["id"])
        if key not in seen:
            unique.append((kind, item))
            seen.add(key)
    selected = unique
    if not selected:
        parser.error("No assets selected.")

    total = sum(item_size(item, kind) for kind, item in selected)
    required = int(total * (1.0 + max(args.reserve_percent, 0.0) / 100.0))
    destination = args.destination.expanduser().resolve()
    disk_root = destination if destination.exists() else destination.parent
    while not disk_root.exists() and disk_root != disk_root.parent:
        disk_root = disk_root.parent
    free = shutil.disk_usage(disk_root).free

    print(f"Selected assets: {len(selected)}")
    for kind, item in selected:
        size = item_size(item, kind)
        estimate = f"{size / 1_000_000_000:.2f} GB" if size else "size unknown"
        license_text = item.get("license", "license not recorded")
        print(f"[{kind}] {item['id']} | {estimate} | revision {item['revision']} | {license_text}")
    print(f"Catalog size total: {total / 1_000_000_000_000:.3f} TB")
    print(f"Required with {args.reserve_percent:.1f}% reserve: {required / 1_000_000_000_000:.3f} TB")
    print(f"Free space at destination: {free / 1_000_000_000_000:.3f} TB")
    print(f"Destination: {destination}")
    print("Dataset sizes marked as lower bounds may require more storage than this estimate.")

    if free < required:
        print("Insufficient free disk space. No download was started.", file=sys.stderr)
        return 2
    if not args.execute:
        print("DRY RUN: no files were downloaded. Add --execute --accept-terms after checking the licenses.")
        return 0
    if not args.accept_terms:
        print("Refusing: review the listed licenses/source terms and pass --accept-terms.", file=sys.stderr)
        return 2

    try:
        from huggingface_hub import snapshot_download
    except ImportError:
        print("Install huggingface_hub in the local environment first.", file=sys.stderr)
        return 2

    destination.mkdir(parents=True, exist_ok=True)
    failures = 0
    for kind, item in selected:
        target = make_destination(destination, kind, item)
        patterns = item.get("allow_patterns") if kind == "model" else [
            item.get("file_pattern", "**/*"), "README*", "LICENSE*", "*.md"
        ]
        patterns = [p for p in patterns if p]
        print(f"\nTransferring {kind}: {item['id']}")
        try:
            snapshot_download(
                repo_id=item["id"],
                repo_type="model" if kind == "model" else "dataset",
                revision=item["revision"],
                local_dir=str(target),
                allow_patterns=patterns,
            )
            actual_files = [
                p for p in target.rglob("*")
                if p.is_file() and ".cache" not in p.parts
                and p.name != "HYBIRDMOE_ASSET_RECEIPT.json"
            ]
            actual_bytes = sum(p.stat().st_size for p in actual_files)
            receipt = {
                "record_type": "local-third-party-asset-copy",
                "ownership": "third-party artifact; original ownership and license retained",
                "id": item["id"],
                "purpose": item.get("purpose"),
                "revision": item["revision"],
                "source_url": item.get("url"),
                "license": item.get("license"),
                "file_count": len(actual_files),
                "total_bytes": actual_bytes,
                "downloaded_to": str(target),
                "stored_in_git": False,
                "offline_inference_api_required": False,
            }
            (target / "HYBIRDMOE_ASSET_RECEIPT.json").write_text(
                json.dumps(receipt, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
            print(f"Saved {len(actual_files)} files ({actual_bytes:,} bytes)")
        except Exception as exc:
            failures += 1
            print(f"FAILED {item['id']}: {exc}", file=sys.stderr)

    if failures:
        print(f"\nCompleted with {failures} failed asset(s). Check access gates, licenses, and storage.")
        return 1
    print("\nAll selected transfers completed. These files remain local and are not uploaded to GitHub.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
