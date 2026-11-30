#!/usr/bin/env python3
"""Structural sanity checks for CoreAI JSON Schema contracts (stdlib only)."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
SCHEMAS = {
    "goal-contract.schema.json": {
        "required": {"contractId", "agentId", "ownerId", "goal", "scope", "capabilities", "autonomy", "issuedAt", "expiresAt", "signature"},
        "properties": {"signature", "scope", "capabilities"},
    },
    "skill-manifest.schema.json": {
        "required": {"id", "version", "capabilities", "steps", "evidence", "approval", "executable"},
        "properties": {"approval", "evidence", "executable"},
    },
    "memory-fact.schema.json": {
        "required": {"id", "scopeId", "subject", "predicate", "value", "sourceId", "confidence", "recordedAt"},
        "properties": {"sourceId", "confidence"},
    },
    "external-agent-envelope.schema.json": {
        "required": {"schemaVersion", "requestId", "scopeId", "capability", "input"},
        "properties": {"requestId", "scopeId", "capability", "input"},
    },
}


def fail(message: str) -> None:
    print(f"FAIL: {message}", file=sys.stderr)
    raise SystemExit(1)


def validate_node(node: Any, path: str) -> None:
    if not isinstance(node, dict):
        fail(f"{path} must be a schema object")
    if "type" in node and node["type"] == "object":
        properties = node.get("properties", {})
        required = node.get("required", [])
        if not isinstance(properties, dict) or not isinstance(required, list):
            fail(f"{path} has invalid object properties/required")
        if any(not isinstance(key, str) for key in required):
            fail(f"{path}.required must contain strings")
        missing = set(required) - set(properties)
        if missing:
            fail(f"{path}.required references missing properties: {sorted(missing)}")
        for key, child in properties.items():
            validate_node(child, f"{path}.properties.{key}")
    if "type" in node and node["type"] == "array":
        if "items" not in node:
            fail(f"{path} array schema is missing items")
        validate_node(node["items"], f"{path}.items")
    for keyword in ("allOf", "anyOf", "oneOf"):
        if keyword in node:
            if not isinstance(node[keyword], list) or not node[keyword]:
                fail(f"{path}.{keyword} must be a non-empty array")
            for index, child in enumerate(node[keyword]):
                validate_node(child, f"{path}.{keyword}[{index}]")
    for keyword in ("if", "then", "else", "not"):
        if keyword in node:
            validate_node(node[keyword], f"{path}.{keyword}")
    if "additionalProperties" in node and not isinstance(node["additionalProperties"], (bool, dict)):
        fail(f"{path}.additionalProperties must be boolean or a schema")
    if isinstance(node.get("additionalProperties"), dict):
        validate_node(node["additionalProperties"], f"{path}.additionalProperties")


def main() -> int:
    for filename, expectations in SCHEMAS.items():
        path = ROOT / "schemas" / filename
        try:
            schema = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            fail(f"{filename}: {exc}")
        if schema.get("$schema") != "https://json-schema.org/draft/2020-12/schema":
            fail(f"{filename} must declare JSON Schema 2020-12")
        if schema.get("type") != "object" or not isinstance(schema.get("properties"), dict):
            fail(f"{filename} must define an object schema")
        if not expectations["required"].issubset(set(schema.get("required", []))):
            fail(f"{filename} is missing required contract fields")
        if not expectations["properties"].issubset(set(schema["properties"])):
            fail(f"{filename} is missing expected properties")
        validate_node(schema, filename)

    skill = json.loads((ROOT / "schemas" / "skill-manifest.schema.json").read_text(encoding="utf-8"))
    if not skill.get("allOf") or not any("if" in rule and "then" in rule for rule in skill["allOf"]):
        fail("skill manifest must gate executable status through approval requirements")
    print(f"OK: {len(SCHEMAS)} governance and adapter schemas passed structural checks")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
