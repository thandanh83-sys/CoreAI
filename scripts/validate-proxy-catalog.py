#!/usr/bin/env python3
"""Validate CoreAI's proxy capability inventory and repository references."""
from __future__ import annotations
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILE = ROOT / "CATALOG" / "proxy-types.json"
EXPECTED_GROUPS = {
    "model_inference_routing": 30,
    "agent_tool_protocols": 30,
    "rag_vector_knowledge": 25,
    "data_acquisition_sources": 30,
    "ai_security_compliance": 25,
    "network_infrastructure_protocols": 30,
    "mobile_edge_endpoints": 30,
}
VALID_STATUS = {
    "COREAI_SUPPORT_CAPABILITY_ONLY",
    "PROPOSED_ADAPTER_NOT_IMPLEMENTED",
    "RESTRICTED_REVIEW_REQUIRED",
    "PRIVILEGED_INFRASTRUCTURE_REVIEW",
}
VALID_RISK = {"low", "medium", "high"}

def fail(message: str) -> None:
    print("ERROR:", message, file=sys.stderr)
    raise SystemExit(1)

def main() -> None:
    data = json.loads(FILE.read_text(encoding="utf-8"))
    modules = data.get("modules")
    if not isinstance(modules, list) or len(modules) != 200:
        fail("expected exactly 200 proxy categories")
    ids = [x.get("id") for x in modules]
    if len(set(ids)) != 200:
        fail("proxy IDs must be unique")
    if data.get("inventory_count") != len(modules):
        fail("inventory_count mismatch")
    groups = Counter(x.get("group") for x in modules)
    if groups != Counter(EXPECTED_GROUPS):
        fail(f"group counts mismatch: {dict(groups)}")
    statuses = Counter(x.get("integration_status") for x in modules)
    risks = Counter(x.get("risk_level") for x in modules)
    if set(statuses) - VALID_STATUS:
        fail("unknown integration status")
    if set(risks) - VALID_RISK:
        fail("unknown risk level")
    if dict(statuses) != data.get("integration_status_counts"):
        fail("integration status totals mismatch")
    if dict(risks) != data.get("risk_level_counts"):
        fail("risk level totals mismatch")
    for item in modules:
        has_mapping = bool(item.get("existing_coreai_components") or item.get("existing_source_or_config_paths"))
        if item.get("integration_status") == "COREAI_SUPPORT_CAPABILITY_ONLY" and not has_mapping:
            fail(f"support status without supporting path: {item.get('id')}")
        if item.get("integration_status") == "PROPOSED_ADAPTER_NOT_IMPLEMENTED" and has_mapping:
            fail(f"proposed status contains an existing mapping: {item.get('id')}")
        for key in ("existing_coreai_components", "existing_source_or_config_paths"):
            for ref in item.get(key, []):
                path = ROOT / ref.rstrip("/")
                if not path.exists():
                    fail(f"broken repository reference {item['id']}: {ref}")
    print("Proxy catalog valid: 200 unique types across 7 groups.")
    print("Integration states:", dict(statuses))
    print("Risk levels:", dict(risks))

if __name__ == "__main__":
    main()
