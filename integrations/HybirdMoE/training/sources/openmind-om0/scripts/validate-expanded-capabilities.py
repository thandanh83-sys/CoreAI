#!/usr/bin/env python3
"""Validate CoreAI's 200-entry reference-only expanded capability catalog."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
CATALOG_PATH = ROOT / "CATALOG" / "expanded-capabilities.json"
COMPONENTS_PATH = ROOT / "CATALOG" / "discovered-components.json"
SCHEMA_PATH = ROOT / "schemas" / "expanded-capabilities.schema.json"

EXPECTED_GROUPS = [
    ("multimodal-perception-ingestion", 9, 33, 25),
    ("knowledge-search-memory", 34, 58, 25),
    ("reasoning-planning-decision", 59, 83, 25),
    ("agent-tools-execution", 84, 108, 25),
    ("conversation-ui-multiplatform", 109, 133, 25),
    ("validation-safety-evolution", 134, 158, 25),
    ("domain-environment-operations", 159, 208, 50),
]
EXPECTED_STATUSES = {"PARTIAL_FOUNDATION", "NOT_IMPLEMENTED"}


def read_json(path: Path) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"Cannot read valid JSON from {path.relative_to(ROOT)}: {exc}") from exc
    if not isinstance(value, dict):
        raise ValueError(f"{path.relative_to(ROOT)} must contain a JSON object")
    return value


def validate() -> dict[str, int]:
    catalog = read_json(CATALOG_PATH)
    components_catalog = read_json(COMPONENTS_PATH)
    schema = read_json(SCHEMA_PATH)

    if catalog.get("schema_version") != 1:
        raise ValueError("Unsupported expanded capability catalog schema_version")
    if catalog.get("catalog_id") != "coreai-expanded-capabilities-200":
        raise ValueError("Unexpected catalog_id")
    if catalog.get("status") != "REFERENCE_ONLY_GAP_ANALYSIS":
        raise ValueError("The capability catalog must remain reference-only")
    if catalog.get("numbering") != {"first": 9, "last": 208, "count": 200}:
        raise ValueError("Catalog numbering must be exactly 9–208 (200 entries)")
    if catalog.get("capability_count") != 200:
        raise ValueError("capability_count must equal 200")

    if schema.get("$schema") != "https://json-schema.org/draft/2020-12/schema":
        raise ValueError("Capability schema must declare JSON Schema draft 2020-12")
    if schema.get("$id") != "https://thandanh83-sys.github.io/CoreAI/schemas/expanded-capabilities.schema.json":
        raise ValueError("Capability schema $id does not match its repository path")

    groups = catalog.get("groups")
    if not isinstance(groups, list) or len(groups) != len(EXPECTED_GROUPS):
        raise ValueError("Expected exactly seven capability groups")
    for group, (group_id, start, end, count) in zip(groups, EXPECTED_GROUPS, strict=True):
        if group.get("id") != group_id:
            raise ValueError(f"Unexpected group ID: {group.get('id')}")
        if group.get("range") != [start, end] or group.get("count") != count:
            raise ValueError(f"Incorrect range/count for group {group_id}")

    entries = catalog.get("capabilities")
    if not isinstance(entries, list) or len(entries) != 200:
        raise ValueError("Expected exactly 200 capability records")

    enabled = {
        component.get("id")
        for component in components_catalog.get("components", [])
        if component.get("enabled") is True
    }
    if not enabled:
        raise ValueError("No enabled component manifests found")

    seen_ids: set[str] = set()
    seen_numbers: set[int] = set()
    partial = 0
    not_implemented = 0
    mapped_components: set[str] = set()

    group_by_number = {
        number: group_id
        for group_id, start, end, _ in EXPECTED_GROUPS
        for number in range(start, end + 1)
    }

    for entry in entries:
        if not isinstance(entry, dict):
            raise ValueError("Each capability record must be an object")
        number = entry.get("number")
        capability_id = entry.get("id")
        if not isinstance(number, int) or number not in range(9, 209):
            raise ValueError(f"Invalid capability number: {number}")
        if number in seen_numbers:
            raise ValueError(f"Duplicate capability number: {number}")
        seen_numbers.add(number)

        if not isinstance(capability_id, str) or not capability_id:
            raise ValueError(f"Capability {number} requires an ID")
        if capability_id in seen_ids:
            raise ValueError(f"Duplicate capability ID: {capability_id}")
        seen_ids.add(capability_id)

        if entry.get("group") != group_by_number[number]:
            raise ValueError(f"Capability {number} is assigned to the wrong group")
        operations = entry.get("operations")
        if not isinstance(operations, list) or not operations or not all(
            isinstance(operation, str) and operation.strip() for operation in operations
        ):
            raise ValueError(f"Capability {capability_id} requires non-empty operation descriptions")

        status = entry.get("status")
        related = entry.get("related_components")
        if status not in EXPECTED_STATUSES:
            raise ValueError(f"Unsupported status for {capability_id}: {status}")
        if not isinstance(related, list) or len(set(related)) != len(related):
            raise ValueError(f"related_components must be a unique list for {capability_id}")
        unknown = sorted(set(related) - enabled)
        if unknown:
            raise ValueError(f"{capability_id} references missing/disabled components: {unknown}")

        if related and status != "PARTIAL_FOUNDATION":
            raise ValueError(f"{capability_id} has mapped foundations but is not marked PARTIAL_FOUNDATION")
        if not related and status != "NOT_IMPLEMENTED":
            raise ValueError(f"{capability_id} has no mapped foundation but is not marked NOT_IMPLEMENTED")
        if not isinstance(entry.get("coverage_note"), str) or not entry["coverage_note"].strip():
            raise ValueError(f"{capability_id} requires a coverage_note")

        if related:
            partial += 1
            mapped_components.update(related)
        else:
            not_implemented += 1

    if seen_numbers != set(range(9, 209)):
        raise ValueError("Capability numbering must be continuous from 9 through 208")
    if partial + not_implemented != 200:
        raise ValueError("Capability status totals do not add up to 200")

    return {
        "capabilities": len(entries),
        "groups": len(groups),
        "partial_foundations": partial,
        "not_implemented": not_implemented,
        "mapped_components": len(mapped_components),
        "enabled_components": len(enabled),
    }


def main() -> int:
    try:
        result = validate()
    except (ValueError, TypeError) as exc:
        print(f"Expanded capability validation failed: {exc}", file=sys.stderr)
        return 1

    print(
        "Expanded capability catalog valid: "
        f"{result['capabilities']} capabilities across {result['groups']} groups; "
        f"{result['partial_foundations']} partial foundations, "
        f"{result['not_implemented']} not implemented, "
        f"{result['mapped_components']} related components."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
