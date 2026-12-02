#!/usr/bin/env python3
"""Fetch selected open LLM training sources and model snapshots outside Git.

Install: python -m pip install -U huggingface_hub
Run:     python tools/fetch_open_training_assets.py --models
Sources: python tools/fetch_open_training_assets.py --sources
Datasets: explicitly select with --datasets OWNER/REPO (large downloads).
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "training-assets" / "manifest.json"
DEFAULT_DEST = ROOT / "artifacts" / "open-training"

def load_manifest():
    return json.loads(MANIFEST.read_text(encoding="utf-8"))

def run_git(repo_url: str, target: Path, force: bool = False) -> dict:
    if target.exists():
        if not force:
            return {"status": "skipped-existing", "path": str(target)}
        shutil.rmtree(target)
    target.parent.mkdir(parents=True, exist_ok=True)
    proc = subprocess.run(
        ["git", "clone", "--depth", "1", repo_url, str(target)],
        text=True, capture_output=True
    )
    if proc.returncode:
        return {"status": "error", "error": (proc.stderr or proc.stdout).strip()}
    rev = subprocess.run(
        ["git", "-C", str(target), "rev-parse", "HEAD"],
        text=True, capture_output=True, check=True
    ).stdout.strip()
    return {"status": "downloaded", "path": str(target), "resolved_commit": rev}

def fetch_hf(repo_id: str, repo_type: str, target: Path, revision: str | None, token: str | None) -> dict:
    try:
        from huggingface_hub import snapshot_download
    except ImportError:
        return {
            "status": "missing-dependency",
            "error": "Install with: python -m pip install -U huggingface_hub"
        }
    try:
        path = snapshot_download(
            repo_id=repo_id,
            repo_type=repo_type,
            revision=revision,
            local_dir=str(target),
            token=token,
        )
        return {
            "status": "downloaded",
            "path": str(Path(path).resolve()),
            "revision": revision or "default branch at download time",
        }
    except Exception as exc:  # report per-repository failures; continue other downloads
        return {"status": "error", "error": f"{type(exc).__name__}: {exc}"}

def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch open LLM training assets to local storage.")
    parser.add_argument("--models", action="store_true", help="Download the selected model repositories.")
    parser.add_argument("--sources", action="store_true", help="Clone training/framework source repositories.")
    parser.add_argument("--datasets", nargs="*", metavar="OWNER/REPO",
                        help="Download only the named dataset repositories. Dataset downloads can be very large.")
    parser.add_argument("--destination", type=Path, default=DEFAULT_DEST,
                        help="Local destination (default: artifacts/open-training; ignored by Git).")
    parser.add_argument("--force", action="store_true", help="Replace existing source clones.")
    parser.add_argument("--token-env", default="HF_TOKEN",
                        help="Environment variable containing a Hugging Face token (default: HF_TOKEN).")
    args = parser.parse_args()

    if not (args.models or args.sources or args.datasets is not None):
        parser.error("Choose at least one of --models, --sources or --datasets.")
    if args.datasets is not None and not args.datasets:
        parser.error("--datasets requires one or more OWNER/REPO IDs.")

    manifest = load_manifest()
    destination = args.destination.resolve()
    results = {
        "created_at_utc": datetime.now(timezone.utc).isoformat(),
        "destination": str(destination),
        "items": []
    }
    token = os.environ.get(args.token_env)

    if args.models:
        for item in manifest["models"]:
            target = destination / "models" / item["repo"].replace("/", "--")
            result = fetch_hf(item["repo"], "model", target, item.get("revision"), token)
            results["items"].append({"type": "model", "repo": item["repo"], **result})
            print(f'[model] {item["repo"]}: {result["status"]}')

    if args.sources:
        for item in manifest["source_repositories"]:
            target = destination / "sources" / item["name"]
            result = run_git(item["url"], target, args.force)
            results["items"].append({"type": "source", "name": item["name"], "url": item["url"], **result})
            print(f'[source] {item["name"]}: {result["status"]}')

    if args.datasets is not None:
        known = {item["repo"]: item for item in manifest["datasets"]}
        unknown = [repo for repo in args.datasets if repo not in known]
        if unknown:
            parser.error("Dataset not in reviewed allowlist: " + ", ".join(unknown))
        for repo in args.datasets:
            item = known[repo]
            target = destination / "datasets" / repo.replace("/", "--")
            result = fetch_hf(repo, "dataset", target, item.get("revision"), token)
            results["items"].append({"type": "dataset", "repo": repo, **result})
            print(f'[dataset] {repo}: {result["status"]}')

    destination.mkdir(parents=True, exist_ok=True)
    report = destination / "download-report.json"
    report.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Report: {report}")
    failures = [item for item in results["items"] if item["status"] not in ("downloaded", "skipped-existing")]
    return 1 if failures else 0

if __name__ == "__main__":
    raise SystemExit(main())
