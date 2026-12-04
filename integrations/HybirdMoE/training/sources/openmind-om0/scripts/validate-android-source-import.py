#!/usr/bin/env python3
"""Validate Android source archive manifest, tree indexes and pinned gitlinks."""
from __future__ import annotations
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "sources/android-platforms/SOURCE_IMPORT.json"

def fail(message: str) -> None:
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)

def main() -> int:
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    repositories = manifest.get("repositories", [])
    if len(repositories) != 4:
        fail(f"expected 4 source records, found {len(repositories)}")
    totals = {"entries": 0, "blobs": 0, "dirs": 0, "bytes": 0}
    expected_submodules = set()
    config = subprocess.run(
        ["git", "config", "--file", str(ROOT / ".gitmodules"), "--get-regexp",
         r"^submodule\..*\.(path|url|branch)$"],
        cwd=ROOT, check=True, text=True, capture_output=True,
    ).stdout
    for item in repositories:
        index_path = ROOT / item["index_file"]
        index = json.loads(index_path.read_text(encoding="utf-8"))
        if index.get("repository") != item["repository"]:
            fail(f"repository mismatch in {index_path}")
        if index.get("source_commit") != item["source_commit"]:
            fail(f"commit mismatch in {index_path}")
        if index.get("tree_sha") != item["tree_sha"]:
            fail(f"tree SHA mismatch in {index_path}")
        entries = index.get("entries", [])
        counts = index.get("counts", {})
        actual = {
            "entries": len(entries),
            "blobs": sum(e.get("type") == "blob" for e in entries),
            "dirs": sum(e.get("type") == "tree" for e in entries),
            "bytes": sum(e.get("size", 0) for e in entries if e.get("type") == "blob"),
        }
        for key, value in actual.items():
            if counts.get(key) != value:
                fail(f"{key} mismatch for {item['repository']}: {counts.get(key)} != {value}")
            totals[key] += value
        if item.get("submodule"):
            path = item["submodule_path"]
            expected_submodules.add(path)
            if item.get("status") != "IMPORTED_PINNED_SUBMODULE_REFERENCE_ONLY":
                fail(f"unexpected submodule status for {path}")
            if path not in config or item["url"] not in config:
                fail(f".gitmodules entry missing for {path}")
            result = subprocess.run(
                ["git", "ls-tree", "HEAD", "--", path],
                cwd=ROOT, check=True, text=True, capture_output=True,
            ).stdout.strip()
            expected = f"160000 commit {item['source_commit']}\t{path}"
            if result != expected:
                fail(f"gitlink mismatch for {path}: {result!r} != {expected!r}")
        elif item.get("status") != "REFERENCE_ONLY_LICENSE_UNVERIFIED":
            fail(f"unlicensed source must remain metadata-only: {item['repository']}")
    if totals != {k: manifest["totals"][k] for k in totals}:
        fail(f"manifest totals mismatch: {totals} != {manifest.get('totals')}")
    if manifest["totals"].get("repository_count") != len(repositories):
        fail("repository_count mismatch")
    if expected_submodules != {
        "sources/android-platforms/owncloud-android",
        "sources/android-platforms/bitwarden-android",
    }:
        fail(f"unexpected Android submodule set: {sorted(expected_submodules)}")
    print(
        "Android source archive OK: "
        f"{totals['entries']} entries, {totals['blobs']} blobs, "
        f"{totals['dirs']} directories, {totals['bytes']} bytes; "
        f"{len(expected_submodules)} pinned submodules."
    )
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
