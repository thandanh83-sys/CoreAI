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
import tempfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "training-assets" / "manifest.json"
SOURCE_LOCK = ROOT / "training-assets" / "source-lock.json"
DEFAULT_DEST = ROOT / "artifacts" / "open-training"

def load_manifest():
    return json.loads(MANIFEST.read_text(encoding="utf-8"))

def run_git(repo_url: str, target: Path, revision: str, force: bool = False) -> dict:
    """Materialize one exact source commit without deleting existing user data."""
    target.parent.mkdir(parents=True, exist_ok=True)

    def git(args: list[str], cwd: Path | None = None):
        return subprocess.run(
            ["git", *(["-C", str(cwd)] if cwd else []), *args],
            text=True, capture_output=True
        )

    if target.exists():
        if not target.is_dir() or not (target / ".git").exists():
            return {"status": "path-conflict", "path": str(target),
                    "error": "Target exists but is not a Git working tree; it was left untouched."}
        remote = git(["remote", "get-url", "origin"], target)
        if remote.returncode or remote.stdout.strip().removesuffix(".git") != repo_url.removesuffix(".git"):
            return {"status": "remote-mismatch", "path": str(target),
                    "error": "Existing clone origin does not match the locked repository; it was left untouched."}
        dirty = git(["status", "--porcelain", "--untracked-files=all"], target)
        if dirty.returncode or dirty.stdout.strip():
            return {"status": "local-changes", "path": str(target),
                    "error": "Existing clone has local changes; refusing to overwrite them."}
        current = git(["rev-parse", "HEAD"], target)
        current_revision = current.stdout.strip() if current.returncode == 0 else None
        if current_revision == revision:
            return {"status": "skipped-existing", "path": str(target), "resolved_commit": current_revision}
        if not force:
            return {"status": "revision-mismatch", "path": str(target),
                    "resolved_commit": current_revision, "expected_commit": revision,
                    "error": "Use --force to move this clean clone to the pinned commit."}
        fetched = git(["fetch", "--depth", "1", "origin", revision], target)
        if fetched.returncode:
            return {"status": "error", "error": (fetched.stderr or fetched.stdout).strip()}
        checkout = git(["checkout", "--detach", "FETCH_HEAD"], target)
        if checkout.returncode:
            return {"status": "error", "error": (checkout.stderr or checkout.stdout).strip()}
        resolved = git(["rev-parse", "HEAD"], target).stdout.strip()
        if resolved != revision:
            return {"status": "revision-verification-failed", "resolved_commit": resolved,
                    "expected_commit": revision}
        return {"status": "updated", "path": str(target), "resolved_commit": resolved}

    temporary = Path(tempfile.mkdtemp(prefix=target.name + ".", dir=target.parent))
    try:
        initialized = git(["init", str(temporary)])
        if initialized.returncode:
            raise RuntimeError((initialized.stderr or initialized.stdout).strip())
        added = git(["remote", "add", "origin", repo_url], temporary)
        if added.returncode:
            raise RuntimeError((added.stderr or added.stdout).strip())
        fetched = git(["fetch", "--depth", "1", "origin", revision], temporary)
        if fetched.returncode:
            raise RuntimeError((fetched.stderr or fetched.stdout).strip())
        checkout = git(["checkout", "--detach", "FETCH_HEAD"], temporary)
        if checkout.returncode:
            raise RuntimeError((checkout.stderr or checkout.stdout).strip())
        resolved = git(["rev-parse", "HEAD"], temporary).stdout.strip()
        if resolved != revision:
            raise RuntimeError(f"Resolved {resolved}, expected pinned commit {revision}")
        temporary.rename(target)
        return {"status": "downloaded", "path": str(target), "resolved_commit": resolved}
    except (OSError, RuntimeError) as error:
        shutil.rmtree(temporary, ignore_errors=True)
        return {"status": "error", "error": str(error)}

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
    parser.add_argument("--force", action="store_true", help="Move an existing clean clone to the pinned commit; local changes are never overwritten.")
    parser.add_argument("--token-env", default="HF_TOKEN",
                        help="Environment variable containing a Hugging Face token (default: HF_TOKEN).")
    args = parser.parse_args()

    if not (args.models or args.sources or args.datasets is not None):
        parser.error("Choose at least one of --models, --sources or --datasets.")
    if args.datasets is not None and not args.datasets:
        parser.error("--datasets requires one or more OWNER/REPO IDs.")

    manifest = load_manifest()
    source_lock = json.loads(SOURCE_LOCK.read_text(encoding="utf-8"))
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
        for item in source_lock["sources"]:
            name = Path(item["path"]).name
            target = destination / "sources" / name
            result = run_git(item["repository"], target, item["commit"], args.force)
            results["items"].append({
                "type": "source", "name": name, "url": item["repository"],
                "expected_commit": item["commit"], **result
            })
            print(f'[source] {name}: {result["status"]}')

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
