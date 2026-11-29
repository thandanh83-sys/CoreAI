#!/usr/bin/env python3
"""Validate the proposed 200-module GDScript catalog without requiring Godot."""
from __future__ import annotations

import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "CATALOG" / "gdscript-support-modules.json"
VALID_STATES = {
    "EXISTING_GDSCRIPT_SOURCE",
    "EXISTING_COREAI_CAPABILITY",
    "PLANNED_GODOT_NATIVE",
}
EXPECTED_GROUPS = {
    "ui_theme_visual": 25,
    "multi_agent_orchestration": 25,
    "prompt_context": 25,
    "memory_rag_knowledge_graph": 25,
    "taxonomy_validation": 25,
    "networking_integrations": 25,
    "evaluation_safety_observability": 25,
    "simulation_environment_tooling": 25,
}

def fail(message: str) -> None:
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)

def main() -> None:
    data = json.loads(CATALOG.read_text(encoding="utf-8"))
    modules = data.get("modules")
    if not isinstance(modules, list) or len(modules) != 200:
        fail("catalog must contain exactly 200 modules")
    if data.get("inventory_count") != len(modules):
        fail("inventory_count does not match modules length")
    filenames = [m.get("filename") for m in modules]
    if len(set(filenames)) != 200:
        fail("module filenames must be unique")
    ids = [m.get("module_id") for m in modules]
    if len(set(ids)) != 200:
        fail("module IDs must be unique")
    counts = Counter(m.get("group") for m in modules)
    if counts != Counter(EXPECTED_GROUPS):
        fail(f"group counts mismatch: {dict(counts)}")
    state_counts = Counter(m.get("implementation_state") for m in modules)
    if set(state_counts) - VALID_STATES:
        fail("unknown implementation_state found")
    if dict(state_counts) != data.get("implementation_state_counts"):
        fail("implementation_state_counts mismatch")
    for module in modules:
        if not isinstance(module.get("ordinal"), int) or not 1 <= module["ordinal"] <= 200:
            fail(f"invalid ordinal: {module.get('filename')}")
        if not str(module.get("filename", "")).startswith("ai_") or not str(module.get("filename", "")).endswith(".gd"):
            fail(f"invalid GDScript filename: {module.get('filename')}")
        target = module.get("target_path", "")
        if not target.startswith("library/native_runtime/godot_ai_helpers/scripts/"):
            fail(f"unsafe or unexpected target path: {target}")
        for source_path in module.get("existing_gdscript_sources", []):
            if not (ROOT / source_path).is_file():
                fail(f"declared GDScript source does not exist: {source_path}")
        for core_path in module.get("existing_coreai_components", []):
            candidate = ROOT / core_path
            if not candidate.exists():
                fail(f"declared CoreAI reuse path does not exist: {core_path}")
        if module["implementation_state"] == "EXISTING_GDSCRIPT_SOURCE" and not module.get("existing_gdscript_sources"):
            fail(f"existing-source state has no source: {module['filename']}")
        if module["implementation_state"] == "EXISTING_COREAI_CAPABILITY" and not module.get("existing_coreai_components"):
            fail(f"existing-component state has no mapping: {module['filename']}")
    print("GDScript module catalog valid: 200 unique modules across 8 groups.")
    print("State counts:", dict(state_counts))

if __name__ == "__main__":
    main()
