#!/usr/bin/env python3
"""Validate the integrated platform, proxy and metadata catalog family."""
from __future__ import annotations
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = {
    "platforms": ("CATALOG/platform-registry.json", 200, 8),
    "proxy_types": ("CATALOG/proxy-types.json", 200, 7),
    "ai_metadata_fields": ("CATALOG/ai-metadata-fields.json", 200, 14),
    "html_metadata": ("CATALOG/html-meta-reference.json", 210, 8),
}

def fail(message: str) -> None:
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)

def load_json(relative: str):
    path = ROOT / relative
    if not path.is_file():
        fail(f"missing JSON file: {relative}")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        fail(f"invalid JSON at {relative}: {exc}")

def require_file(relative: str | None) -> None:
    if relative and not (ROOT / relative).is_file():
        fail(f"missing referenced file: {relative}")

def main() -> None:
    index = load_json("CATALOG/integrated-ecosystem-registry.json")
    platform = load_json("CATALOG/platform-registry.json")
    proxy = load_json("CATALOG/proxy-types.json")
    metadata = load_json("CATALOG/ai-metadata-fields.json")
    html_meta = load_json("CATALOG/html-meta-reference.json")

    if index.get("catalog_count") != 4 or len(index.get("catalogs", [])) != 4:
        fail("combined registry must link exactly four catalog families")

    p_items = platform.get("modules", [])
    if platform.get("inventory_count") != 200 or len(p_items) != 200:
        fail("platform registry must contain 200 entries")
    if len({x.get("id") for x in p_items}) != 200:
        fail("platform IDs are not unique")
    p_groups = platform.get("groups", [])
    if len(p_groups) != 8:
        fail("platform registry must contain eight groups")
    for group in p_groups:
        if sum(1 for x in p_items if x.get("group") == group.get("id")) != group.get("platform_count"):
            fail(f"platform group count mismatch: {group.get('id')}")

    x_items = proxy.get("modules", [])
    if proxy.get("inventory_count") != 200 or len(x_items) != 200:
        fail("proxy catalog must contain 200 entries")
    if len({x.get("id") for x in x_items}) != 200:
        fail("proxy IDs are not unique")
    if len(proxy.get("groups", [])) != 7:
        fail("proxy catalog must contain seven groups")

    fields = metadata.get("fields", [])
    if metadata.get("field_count") != 200 or len(fields) != 200:
        fail("AI metadata registry must contain 200 fields")
    if len({x.get("key") for x in fields}) != 200:
        fail("AI metadata field keys are not unique")
    namespaces = metadata.get("namespaces", {})
    if sum(namespaces.values()) != 200 or len(namespaces) != 14:
        fail("AI metadata namespace totals must equal 200 across 14 namespaces")

    rules = html_meta.get("rules", [])
    if html_meta.get("submitted_example_count") != 210:
        fail("HTML metadata submitted example count must remain 210")
    if len(rules) != 8:
        fail("HTML metadata examples must be normalized into eight rule groups")

    seen = set()
    for entry in index.get("catalogs", []):
        key = entry.get("id")
        if key not in EXPECTED or key in seen:
            fail(f"unknown or duplicate catalog ID: {key}")
        seen.add(key)
        path, count, group_count = EXPECTED[key]
        if entry.get("catalog_path") != path:
            fail(f"incorrect catalog path for {key}")
        if key == "html_metadata":
            if entry.get("submitted_example_count") != count or entry.get("normalized_rule_group_count") != group_count:
                fail("combined HTML metadata summary is stale")
        else:
            if entry.get("item_count") != count or entry.get("group_count") != group_count:
                fail(f"combined count is stale for {key}")
        for field in ("catalog_path", "schema_path", "guide_path", "policy_path"):
            require_file(entry.get(field))
    if seen != set(EXPECTED):
        fail("combined registry is missing a catalog family")

    require_file("schemas/integrated-ecosystem-registry.schema.json")
    require_file("docs/ECOSYSTEM_REGISTRY.md")
    print("Integrated ecosystem registry valid.")
    print("Platforms: 200 | Proxy types: 200 | AI metadata fields: 200 | HTML metadata examples assessed: 210")
    print("All four catalog families and referenced files are present.")

if __name__ == "__main__":
    main()
