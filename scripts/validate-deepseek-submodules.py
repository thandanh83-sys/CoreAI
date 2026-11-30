#!/usr/bin/env python3
"""Validate the pinned DeepSeek source submodules without initializing them."""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "sources" / "deepseek" / "SOURCE_IMPORT.json"
GITMODULES = ROOT / ".gitmodules"
SHA = re.compile(r"^[0-9a-f]{40}$")
EXPECTED_REPOSITORIES = {
    "deepseek-ai/deepseek-harness",
    "deepseek-ai/DeepSeek-V3",
    "deepseek-ai/DeepSeek-R1",
    "deepseek-ai/awesome-deepseek-integration",
    "deepseek-ai/DeepSeek-Coder",
    "deepseek-ai/DeepSeek-OCR",
    "deepseek-ai/DeepSeek-LLM",
    "deepseek-ai/DeepSeek-VL2",
}


def fail(message: str) -> None:
    print(f"FAIL: {message}", file=sys.stderr)
    raise SystemExit(1)


def parse_gitmodules(text: str) -> dict[str, dict[str, str]]:
    result: dict[str, dict[str, str]] = {}
    current: dict[str, str] | None = None
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("[submodule ") and line.endswith("]"):
            name = line[len("[submodule "):-1].strip().strip('"')
            current = {}
            result[name] = current
            continue
        if "=" in line and current is not None:
            key, value = line.split("=", 1)
            current[key.strip()] = value.strip()
    return result


def main() -> int:
    try:
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        modules = parse_gitmodules(GITMODULES.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        fail(f"cannot load source import metadata: {exc}")

    if manifest.get("schema_version") != 1:
        fail("unsupported SOURCE_IMPORT schema_version")
    repositories = manifest.get("repositories")
    if not isinstance(repositories, list) or len(repositories) != 8:
        fail("expected exactly eight pinned DeepSeek repositories")

    names = [item.get("repository") for item in repositories if isinstance(item, dict)]
    if set(names) != EXPECTED_REPOSITORIES or len(set(names)) != 8:
        fail("repository inventory differs from the eight approved DeepSeek repositories")
    deepseek_modules = {
        name: module
        for name, module in modules.items()
        if name.startswith("sources/deepseek/")
    }
    if len(deepseek_modules) != 8:
        fail("root .gitmodules must contain exactly eight DeepSeek submodules")

    try:
        listing = subprocess.run(
            ["git", "ls-tree", "-r", "HEAD"],
            cwd=ROOT,
            check=True,
            capture_output=True,
            text=True,
        ).stdout
    except (OSError, subprocess.CalledProcessError) as exc:
        fail(f"cannot inspect committed gitlinks: {exc}")

    gitlinks: dict[str, str] = {}
    for line in listing.splitlines():
        metadata, path = line.split("\t", 1)
        mode, object_type, sha = metadata.split()
        if mode == "160000" and object_type == "commit":
            gitlinks[path] = sha

    seen_paths: set[str] = set()
    for item in repositories:
        repository = item["repository"]
        path = item.get("submodule_path")
        commit = item.get("source_commit")
        tree_sha = item.get("source_tree_sha")
        if not isinstance(path, str) or not path.startswith("sources/deepseek/"):
            fail(f"{repository}: submodule path must be under sources/deepseek/")
        if path in seen_paths:
            fail(f"duplicate submodule path: {path}")
        seen_paths.add(path)
        if not isinstance(commit, str) or not SHA.fullmatch(commit):
            fail(f"{repository}: invalid pinned commit SHA")
        if not isinstance(tree_sha, str) or not SHA.fullmatch(tree_sha):
            fail(f"{repository}: invalid pinned tree SHA")
        if item.get("model_weights_included") is not False:
            fail(f"{repository}: model weights must remain external to this source import")
        if not isinstance(item.get("blob_count"), int) or item["blob_count"] < 0:
            fail(f"{repository}: invalid blob count")
        if not isinstance(item.get("blob_bytes"), int) or item["blob_bytes"] < 0:
            fail(f"{repository}: invalid blob byte count")
        module = modules.get(path)
        if not module:
            fail(f"{repository}: missing .gitmodules stanza for {path}")
        if module.get("path") != path or module.get("url") != item.get("url"):
            fail(f"{repository}: .gitmodules path or URL does not match manifest")
        if module.get("branch") != item.get("branch"):
            fail(f"{repository}: .gitmodules branch does not match manifest")
        if gitlinks.get(path) != commit:
            fail(f"{repository}: committed gitlink does not match pinned commit")

    summary = manifest.get("summary", {})
    if summary.get("repository_count") != 8:
        fail("summary.repository_count must equal eight")
    if summary.get("tracked_blobs") != sum(item["blob_count"] for item in repositories):
        fail("summary tracked_blobs does not match repository entries")
    if summary.get("tracked_blob_bytes") != sum(item["blob_bytes"] for item in repositories):
        fail("summary tracked_blob_bytes does not match repository entries")

    print(
        "OK: 8 DeepSeek submodules, pinned commits, source trees, URLs, "
        "license metadata and Git gitlinks validated"
    )
    print(
        f"Inventory: {summary['tracked_blobs']:,} tracked blobs, "
        f"{summary['tracked_blob_bytes']:,} bytes; model weights excluded"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
