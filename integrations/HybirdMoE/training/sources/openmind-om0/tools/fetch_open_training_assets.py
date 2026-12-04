#!/usr/bin/env python3
"""Optional offline asset verification and explicit Git-source acquisition.

Model weights and datasets are never fetched through Hugging Face Hub APIs or
any hosted inference service. Place files you have licensed/obtained manually
under artifacts/open-training/ and use --verify-local to inventory them.
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_LOCK = ROOT / "training-assets" / "source-lock.json"
DEFAULT_DEST = ROOT / "artifacts" / "open-training"


def run_git(repo_url: str, target: Path, revision: str, force: bool = False) -> dict:
    """Fetch one exact source commit without deleting existing user data."""
    target.parent.mkdir(parents=True, exist_ok=True)

    def git(args: list[str], cwd: Path | None = None):
        return subprocess.run(
            ["git", *(["-C", str(cwd)] if cwd else []), *args],
            text=True, capture_output=True, shell=False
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


def verify_local_assets(destination: Path) -> list[dict]:
    report = []
    for kind in ("models", "datasets"):
        root = destination / kind
        files = sorted(path for path in root.rglob("*") if path.is_file()) if root.exists() else []
        report.append({
            "type": kind,
            "status": "present" if files else "empty",
            "path": str(root),
            "file_count": len(files),
            "total_bytes": sum(path.stat().st_size for path in files),
        })
    return report


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Verify local OpenMind model assets or optionally fetch pinned source-code repositories with Git."
    )
    parser.add_argument("--sources", action="store_true", help="Fetch pinned source-code repositories with Git.")
    parser.add_argument("--models", action="store_true",
                        help="Deprecated: model downloads through hosted APIs are disabled; install licensed files manually.")
    parser.add_argument("--datasets", nargs="*", metavar="OWNER/REPO",
                        help="Deprecated: dataset downloads through hosted APIs are disabled; install licensed files manually.")
    parser.add_argument("--verify-local", action="store_true",
                        help="Inventory model and dataset files already present under the destination.")
    parser.add_argument("--destination", type=Path, default=DEFAULT_DEST)
    parser.add_argument("--force", action="store_true",
                        help="Move an existing clean source clone to its pinned commit; local changes are never overwritten.")
    args = parser.parse_args()

    if args.models or args.datasets is not None:
        parser.error(
            "Automatic model/dataset downloads are disabled. Obtain assets through a method you choose, "
            "verify license/checksum, place them in the local destination, then run --verify-local."
        )
    if not (args.sources or args.verify_local):
        parser.error("Choose --sources or --verify-local.")

    destination = args.destination.expanduser().resolve()
    results = {
        "created_at_utc": datetime.now(timezone.utc).isoformat(),
        "destination": str(destination),
        "network_operations": ["git source fetch"] if args.sources else [],
        "items": [],
    }

    if args.sources:
        source_lock = json.loads(SOURCE_LOCK.read_text(encoding="utf-8"))
        for item in source_lock["sources"]:
            name = Path(item["path"]).name
            target = destination / "sources" / name
            result = run_git(item["repository"], target, item["commit"], args.force)
            results["items"].append({
                "type": "source", "name": name, "repository": item["repository"],
                "expected_commit": item["commit"], **result
            })
            print(f'[source] {name}: {result["status"]}')

    if args.verify_local:
        results["items"].extend(verify_local_assets(destination))

    destination.mkdir(parents=True, exist_ok=True)
    report = destination / "asset-verification-report.json"
    report.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Report: {report}")
    failures = [
        item for item in results["items"]
        if item.get("status") not in ("downloaded", "skipped-existing", "updated", "present", "empty")
    ]
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
