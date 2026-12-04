#!/usr/bin/env python3
"""Vendor the nested OpenMind gitlink sources into this repository as ordinary files.

Run from the HybirdMoE repository root:
  python tools/materialize_openmind_sources.py
Then inspect licenses/notices and commit the resulting source tree.
"""
from __future__ import annotations

import configparser
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_ROOT = ROOT / "training" / "sources" / "openmind-om0"
MODULES = SOURCE_ROOT / ".gitmodules"
PROVENANCE = SOURCE_ROOT / "HYBIRDMOE_SOURCE_PROVENANCE.json"


def run(args: list[str], cwd: Path | None = None) -> None:
    subprocess.run(args, cwd=cwd, check=True)


def main() -> int:
    if not MODULES.is_file() or not PROVENANCE.is_file():
        raise SystemExit("Missing OpenMind .gitmodules or provenance manifest.")
    config = configparser.ConfigParser()
    config.read(MODULES, encoding="utf-8")
    pinned = json.loads(PROVENANCE.read_text(encoding="utf-8")).get(
        "nested_submodule_gitlinks_not_materialized", {}
    )
    entries = []
    for section in config.sections():
        path = config[section].get("path")
        url = config[section].get("url")
        if not path or not url:
            raise SystemExit(f"Incomplete submodule entry: {section}")
        if path not in pinned:
            raise SystemExit(f"No pinned commit recorded for {path}; refusing floating checkout.")
        entries.append((path, url, pinned[path]))

    print(f"Preparing {len(entries)} pinned source repositories.")
    for index, (relative, url, commit) in enumerate(entries, 1):
        destination = SOURCE_ROOT / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        print(f"[{index}/{len(entries)}] {relative} @ {commit}")
        with tempfile.TemporaryDirectory(prefix="hybird-vendor-") as temp:
            checkout = Path(temp) / "repo"
            run(["git", "clone", "--no-checkout", "--filter=blob:none", url, str(checkout)])
            run(["git", "checkout", "--detach", commit], cwd=checkout)
            if destination.exists() and (destination.is_file() or destination.is_symlink()):
                destination.unlink()
            destination.mkdir(parents=True, exist_ok=True)
            shutil.copytree(
                checkout, destination, dirs_exist_ok=True,
                ignore=shutil.ignore_patterns(".git", ".github/workflows"),
            )
        git_dir = destination / ".git"
        if git_dir.is_dir():
            shutil.rmtree(git_dir)
        elif git_dir.exists():
            git_dir.unlink()

    print("All pinned source trees were copied. Review upstream licenses and notices.")
    print("Verify no gitlinks remain, then commit the vendored files:")
    print("  git add training/sources/openmind-om0/sources")
    print('  git commit -m "Vendor pinned OpenMind nested sources"')
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
