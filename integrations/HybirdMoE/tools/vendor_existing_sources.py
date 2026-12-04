#!/usr/bin/env python3
"""Materialize the repository's already-pinned submodules as ordinary directories.

This uses only URLs already recorded in .gitmodules. It does not discover new
repositories, download Git LFS objects, or change upstream licenses.
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]


def run_git(args: list[str], *, cwd: Path = ROOT, env: dict[str, str] | None = None,
            check: bool = True) -> str:
    result = subprocess.run(
        ["git", *args], cwd=cwd, env=env, text=True,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    if check and result.returncode:
        raise RuntimeError(result.stderr.strip() or f"git {' '.join(args)} failed")
    return result.stdout.strip()


def list_gitlinks(repo: Path) -> dict[str, str]:
    output = run_git(["ls-tree", "-r", "HEAD"], cwd=repo)
    found: dict[str, str] = {}
    for line in output.splitlines():
        header, path = line.split("\t", 1)
        mode, kind, sha = header.split()
        if mode == "160000" and kind == "commit":
            found[path] = sha
    return found


def read_submodules() -> list[dict[str, str]]:
    config = ROOT / ".gitmodules"
    if not config.exists():
        return []
    output = run_git(["config", "-f", str(config), "--get-regexp", r"^submodule\..*\.path$"], check=False)
    modules = []
    for line in output.splitlines():
        key, path = line.split(None, 1)
        section = key[:-5]  # remove ".path"
        name = section[len("submodule."):]
        url = run_git(["config", "-f", str(config), "--get", f"{section}.url"])
        safe = PurePosixPath(path)
        if safe.is_absolute() or ".." in safe.parts:
            raise RuntimeError(f"Unsafe submodule path in .gitmodules: {path}")
        modules.append({"name": name, "path": path, "url": url})
    return modules


def is_lfs_pointer(path: Path) -> bool:
    try:
        with path.open("rb") as handle:
            return handle.read(128).startswith(b"version https://git-lfs.github.com/spec/v1")
    except OSError:
        return False


def inspect_checkout(path: Path, max_file_bytes: int) -> tuple[int, int, list[dict[str, str]], list[str]]:
    total_bytes = 0
    lfs_count = 0
    too_large: list[dict[str, str]] = []
    license_files: list[str] = []
    for item in path.rglob("*"):
        if item.is_dir() or item.is_symlink():
            continue
        if item.name.upper().startswith(("LICENSE", "NOTICE", "COPYING")):
            license_files.append(item.relative_to(path).as_posix())
        if is_lfs_pointer(item):
            lfs_count += 1
            continue
        size = item.stat().st_size
        total_bytes += size
        if size > max_file_bytes:
            too_large.append({"path": item.relative_to(path).as_posix(), "size_bytes": str(size)})
    return total_bytes, lfs_count, too_large, sorted(license_files)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Download existing pinned submodules and stage them as ordinary files")
    parser.add_argument("--path", action="append", help="Limit conversion to an exact submodule path; repeatable")
    parser.add_argument("--max-file-mb", type=float, default=95.0,
                        help="Refuse files above this size to stay below GitHub's 100 MiB hard limit")
    args = parser.parse_args()

    if Path(run_git(["rev-parse", "--show-toplevel"])).resolve() != ROOT:
        raise RuntimeError("Run this script from the repository checkout containing the script.")
    modules = read_submodules()
    gitlinks = list_gitlinks(ROOT)
    modules = [m for m in modules if m["path"] in gitlinks]
    weight_modules = [m for m in modules if m["path"].startswith("weights/")]
    if args.path:
        requested_weights = [path for path in args.path if path.startswith("weights/")]
        if requested_weights:
            raise RuntimeError("Model checkpoints are not source-code submodules; use the asset transfer tool instead.")
        wanted = set(args.path)
        unknown = wanted - {m["path"] for m in modules}
        if unknown:
            raise RuntimeError("Unknown submodule path(s): " + ", ".join(sorted(unknown)))
        modules = [m for m in modules if m["path"] in wanted]
    else:
        modules = [m for m in modules if not m["path"].startswith("weights/")]
    if not modules:
        print("No selected submodule gitlinks remain.")
        return 0

    print(f"Selected {len(modules)} existing pinned submodules:")
    for module in modules:
        print(f'  {module["path"]}\t{gitlinks[module["path"]]}\t{module["url"]}')
    if not args.apply:
        print("\nDRY RUN. No files changed. Add --apply to materialize these exact pinned commits.")
        return 0

    status = run_git(["status", "--porcelain", "--untracked-files=all"])
    if status:
        raise RuntimeError("Working tree must be clean before conversion. Commit or stash changes first.")
    max_bytes = int(args.max_file_mb * 1024 * 1024)
    env = os.environ.copy()
    env["GIT_LFS_SKIP_SMUDGE"] = "1"

    staged: list[tuple[dict[str, str], Path, dict[str, object]]] = []
    temp_root = Path(tempfile.mkdtemp(prefix=".hybirdmoe-vendor-stage-", dir=ROOT))
    try:
        for index, module in enumerate(modules):
            path = module["path"]
            expected = gitlinks[path]
            print(f"\nFetching pinned source: {path}")
            run_git(["submodule", "update", "--init", "--depth", "1", "--", path], env=env)
            checkout = ROOT / path
            actual = run_git(["rev-parse", "HEAD"], cwd=checkout)
            if actual != expected:
                raise RuntimeError(f"{path}: checked out {actual}, expected pinned commit {expected}")

            nested = list_gitlinks(checkout)
            stage = temp_root / f"module-{index}"
            shutil.copytree(checkout, stage, symlinks=True,
                            ignore=shutil.ignore_patterns(".git"))
            total, lfs_count, too_large, licenses = inspect_checkout(stage, max_bytes)
            if too_large:
                details = ", ".join(f'{x["path"]} ({int(x["size_bytes"])/1024/1024:.1f} MiB)' for x in too_large[:8])
                raise RuntimeError(
                    f"{path} contains files above {args.max_file_mb} MiB: {details}. "
                    "The source was not converted; use external storage for those files."
                )
            metadata = {
                "record_type": "vendored-third-party-source",
                "source_url": module["url"],
                "source_commit": expected,
                "ownership": "third-party-source; not re-licensed as HybirdMoE",
                "license_and_notice_files": licenses,
                "git_lfs_pointer_files_not_downloaded": lfs_count,
                "nested_submodule_gitlinks_not_materialized": nested,
                "working_tree_bytes_excluding_lfs_pointer_files": total,
            }
            (stage / "HYBIRDMOE_SOURCE_PROVENANCE.json").write_text(
                json.dumps(metadata, indent=2, ensure_ascii=False) + "\n",
                encoding="utf-8",
            )
            staged.append((module, stage, metadata))
            print(f"  copied bytes: {total:,}; LFS pointer files: {lfs_count}; nested gitlinks: {len(nested)}")

        # Only replace gitlinks after every selected checkout has been fetched and inspected.
        for module, stage, metadata in staged:
            path = module["path"]
            run_git(["rm", "--cached", "-q", "--", path])
            destination = ROOT / path
            if destination.is_dir() and not destination.is_symlink():
                shutil.rmtree(destination)
            elif destination.exists() or destination.is_symlink():
                destination.unlink()
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copytree(stage, destination, symlinks=True)
            run_git(["add", "-f", "--", path])

        config = ROOT / ".gitmodules"
        for module, _, _ in staged:
            run_git(["config", "-f", str(config), "--remove-section",
                     f'submodule.{module["name"]}'], check=False)
        remaining = run_git(["config", "-f", str(config), "--list"], check=False)
        if not remaining:
            config.unlink(missing_ok=True)
        run_git(["add", "-A", "--", ".gitmodules"])

        print("\nMaterialization staged. Review git status and inspect every HYBIRDMOE_SOURCE_PROVENANCE.json.")
        print("LFS pointer files are still pointers, not model weights. Nested gitlinks are recorded, not fetched.")
        print(run_git(["status", "--short"]))
    finally:
        shutil.rmtree(temp_root, ignore_errors=True)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        raise SystemExit(2)
