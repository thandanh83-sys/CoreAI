#!/usr/bin/env python3
"""Registry and compatibility checks for OpenMind's pluggable training backends.

This module never executes upstream training code. It validates pipeline declarations
and reports whether the corresponding source submodules are checked out.
"""
from __future__ import annotations
import argparse
import json
from pathlib import Path
from typing import Any

REGISTRY_PATH = Path(__file__).with_name("training-backends.json")
PIPELINE_SCHEMA_VERSION = 1

def load_registry(path: Path = REGISTRY_PATH) -> dict[str, Any]:
    registry = json.loads(path.read_text(encoding="utf-8"))
    if registry.get("schema_version") != 1 or not isinstance(registry.get("backends"), list):
        raise ValueError("Unsupported or malformed training backend registry")
    ids = [item.get("id") for item in registry["backends"]]
    if len(ids) != len(set(ids)) or any(not isinstance(item, str) for item in ids):
        raise ValueError("Training backend IDs must be unique strings")
    return registry

def source_status(backend: dict[str, Any], repo_root: Path) -> str:
    if backend.get("status") == "reference-only":
        return "reference-only"
    source_path = backend.get("source_path")
    if source_path is None:
        return "built-in" if backend.get("status") == "first-party" else "external-reference"
    root = repo_root.resolve()
    candidate = (root / source_path).resolve()
    if root not in candidate.parents:
        return "invalid-path"
    if not candidate.is_dir() or not any(candidate.iterdir()):
        return "not-initialized"
    return "checked-out"

def list_backends(repo_root: Path, registry: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    registry = registry or load_registry()
    return [{"id": item["id"], "role": item["role"], "status": item["status"],
             "source_status": source_status(item, repo_root), "repository": item.get("repository"),
             "notes": item.get("notes", "")} for item in registry["backends"]]

def validate_pipeline(config: dict[str, Any], repo_root: Path, registry: dict[str, Any] | None = None) -> dict[str, Any]:
    registry = registry or load_registry()
    if not isinstance(config, dict) or config.get("schema_version") != PIPELINE_SCHEMA_VERSION:
        raise ValueError("pipeline config must be an object with schema_version=1")
    by_id = {item["id"]: item for item in registry["backends"]}
    selections = (("data_backend", config.get("data_backend"), "data_preparation"),
                  ("pretraining_backend", config.get("pretraining_backend"), "pretraining"),
                  ("post_training_backend", config.get("post_training_backend"), "post_training"))
    for field, backend_id, expected_role in selections:
        if backend_id is None and field == "post_training_backend":
            continue
        if not isinstance(backend_id, str) or backend_id not in by_id:
            raise ValueError(f"{field} must name a registered backend")
        if by_id[backend_id]["role"] != expected_role:
            raise ValueError(f"{field} backend must have role {expected_role}")
        if by_id[backend_id].get("status") != "first-party":
            raise ValueError(f"{field} backend {backend_id} is reference-only and cannot be selected by canonical OpenMind training")
    model, dataset = config.get("model"), config.get("dataset")
    if not isinstance(model, dict) or not isinstance(dataset, dict):
        raise ValueError("model and dataset must be objects")
    for field in ("id", "architecture", "tokenizer", "checkpoint_format"):
        if not isinstance(model.get(field), str) or not model[field].strip():
            raise ValueError(f"model.{field} is required")
    for field in ("path", "source", "license"):
        if not isinstance(dataset.get(field), str) or not dataset[field].strip():
            raise ValueError(f"dataset.{field} is required")
    if dataset.get("provenance_reviewed") is not True:
        raise ValueError("dataset.provenance_reviewed must be true before training")
    if not isinstance(config.get("output_dir"), str) or not config["output_dir"].strip():
        raise ValueError("output_dir is required")
    train_id = config["pretraining_backend"]
    if train_id == "om0-native":
        if model["architecture"] != "openmind-om0-byte" or model["tokenizer"] != "openmind-byte-v1":
            raise ValueError("OM-0 native training only supports openmind-om0-byte + openmind-byte-v1")
        if model["checkpoint_format"] != "openmind-om0-v1":
            raise ValueError("OM-0 native training requires checkpoint_format=openmind-om0-v1")
    elif model["architecture"] == "openmind-om0-byte" or model["tokenizer"] == "openmind-byte-v1":
        raise ValueError("Third-party training backends cannot silently train or load OM-0 byte-level checkpoints")
    selected = [config["data_backend"], train_id]
    if config.get("post_training_backend"):
        selected.append(config["post_training_backend"])
    checks, warnings = [], []
    for backend_id in selected:
        state = source_status(by_id[backend_id], repo_root)
        checks.append({"backend": backend_id, "source_status": state})
        if state not in ("checked-out", "built-in"):
            warnings.append(f"{backend_id}: source is {state}; initialize/install it on the training host before use")
    return {"ok": True, "pipeline_id": config.get("id", "unnamed"),
            "data_backend": config["data_backend"], "pretraining_backend": train_id,
            "post_training_backend": config.get("post_training_backend"), "model": model,
            "dataset": dataset, "output_dir": config["output_dir"], "source_checks": checks,
            "warnings": warnings, "execution": "not-started",
            "note": "Validation only. No dataset is downloaded and no training process is launched."}

def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="OpenMind training backend registry")
    commands = parser.add_subparsers(dest="command", required=True)
    status = commands.add_parser("status", help="List registered backends and checkout state")
    status.add_argument("--repo-root", default=".")
    validate = commands.add_parser("validate", help="Validate a pipeline JSON file")
    validate.add_argument("--config", required=True)
    validate.add_argument("--repo-root", default=".")
    args = parser.parse_args(argv)
    if args.command == "status":
        result = {"backends": list_backends(Path(args.repo_root))}
    else:
        config = json.loads(Path(args.config).read_text(encoding="utf-8"))
        result = validate_pipeline(config, Path(args.repo_root))
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
