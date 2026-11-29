#!/usr/bin/env python3
"""Validate CoreAI's 200-entry platform ecosystem registry."""
from __future__ import annotations
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "CATALOG" / "platform-registry.json"
EXPECTED_GROUPS = {
    "agent_frameworks": 30,
    "workflow_automation": 25,
    "cloud_ai_platforms": 30,
    "inference_runtimes": 25,
    "vector_graph_knowledge": 25,
    "ai_gateway_observability_eval": 25,
    "client_platforms": 20,
    "simulation_edge_hardware": 20,
}
KNOWN_COMPONENTS = {
    "agent-pipeline-orchestrator",
    "workflow-graph-engine",
    "local-agent-runtime",
    "model-provider-router",
    "agent-contract-builder",
    "task-playbook-planner",
    "sequence-scheduler",
    "work-item-dispatch-planner",
    "diagnostic-runner",
    "platform-request-validator",
    "python-runtime-adapter",
    "local-knowledge-agent",
    "local-text-search",
    "knowledge-graph",
    "document-chunker",
    "cached-json-data-hub",
    "source-span-aligner",
    "request-response-bus",
    "prompt-linter-core",
    "evidence-tone-validator",
}

def fail(message: str) -> None:
    print("ERROR:", message, file=sys.stderr)
    raise SystemExit(1)

def main() -> None:
    data = json.loads(CATALOG.read_text(encoding="utf-8"))
    modules = data.get("modules")
    if not isinstance(modules, list) or len(modules) != 200:
        fail("expected exactly 200 platform entries")
    if data.get("inventory_count") != len(modules):
        fail("inventory_count mismatch")
    ids = [item.get("id") for item in modules]
    if len(set(ids)) != 200:
        fail("platform IDs must be unique")
    ordinals = [item.get("ordinal") for item in modules]
    if ordinals != list(range(1, 201)):
        fail("ordinals must be continuous from 1 to 200")
    groups = Counter(item.get("group") for item in modules)
    if groups != Counter(EXPECTED_GROUPS):
        fail(f"group totals mismatch: {dict(groups)}")
    if data.get("group_counts") != dict(groups):
        fail("group_counts does not match modules")
    lifecycle = Counter(item.get("lifecycle_review") for item in modules)
    if dict(lifecycle) != data.get("lifecycle_review_counts"):
        fail("lifecycle_review_counts mismatch")
    for item in modules:
        if item.get("coreai_integration") != "NOT_INTEGRATED_REFERENCE_CATALOG":
            fail(f"catalog record must not imply vendor integration: {item.get('id')}")
        unknown = set(item.get("coreai_related_components", [])) - KNOWN_COMPONENTS
        if unknown:
            fail(f"unknown component IDs for {item.get('id')}: {sorted(unknown)}")
        for path in item.get("local_source_evidence", []):
            if not (ROOT / path).exists():
                fail(f"missing local source evidence for {item.get('id')}: {path}")
    print("Platform registry valid: 200 unique entries across 8 groups.")
    print("Group totals:", dict(groups))
    print("Lifecycle review:", dict(lifecycle))

if __name__ == "__main__":
    main()
