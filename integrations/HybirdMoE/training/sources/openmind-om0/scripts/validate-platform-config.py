#!/usr/bin/env python3
"""Validate the inert CoreAI platform example and its committed contracts."""

from __future__ import annotations

import argparse
import configparser
import json
import re
import sys
from pathlib import Path
from typing import Any


REQUIRED_SECTIONS = {
    "platform", "execution", "models", "storage",
    "discovery", "taxonomy", "governance",
}
EXPECTED_DIMENSIONS = {"AI_TYPE", "IND", "SUB", "USE"}
SECRET_KEY_FRAGMENTS = ("api_key", "apikey", "secret", "password", "access_token", "refresh_token")


def fail(message: str) -> None:
    raise ValueError(message)


def read_json(path: Path) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        fail(f"Cannot read valid JSON from {path}: {exc}")
    if not isinstance(value, dict):
        fail(f"{path} must contain a JSON object")
    return value


def validate(config_path: Path) -> dict[str, int]:
    config_path = config_path.resolve(strict=True)
    parser = configparser.ConfigParser(interpolation=None)
    parser.optionxform = str.lower

    try:
        with config_path.open("r", encoding="utf-8") as stream:
            parser.read_file(stream)
    except (OSError, configparser.Error) as exc:
        fail(f"Invalid INI file {config_path}: {exc}")

    missing = REQUIRED_SECTIONS.difference(parser.sections())
    if missing:
        fail("Missing INI sections: " + ", ".join(sorted(missing)))

    for section in parser.sections():
        for key in parser[section]:
            lowered = key.lower()
            if any(fragment in lowered for fragment in SECRET_KEY_FRAGMENTS):
                fail(f"Do not store secrets in the example config: [{section}] {key}")

    if parser.getboolean("execution", "autonomous-mode", fallback=True):
        fail("autonomous-mode must remain false in the committed example")
    if not parser.getboolean("execution", "require-approval-for-external-write", fallback=False):
        fail("External write actions must require approval by default")

    max_tasks = parser.getint("execution", "max-concurrent-tasks")
    max_provider = parser.getint("execution", "max-provider-concurrency")
    if not 1 <= max_tasks <= 64:
        fail("max-concurrent-tasks must be between 1 and 64")
    if not 1 <= max_provider <= max_tasks:
        fail("max-provider-concurrency must be between 1 and max-concurrent-tasks")

    discovery_enabled = parser.getboolean("discovery", "enabled", fallback=True)
    allowlist = [
        item.strip()
        for item in parser.get("discovery", "allowed-domains", fallback="").split(",")
        if item.strip()
    ]
    if discovery_enabled and not allowlist:
        fail("Discovery cannot be enabled without an explicit domain allowlist")
    hostname = re.compile(r"^(?=.{1,253}$)[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?$")
    for domain in allowlist:
        if not hostname.fullmatch(domain) or ".." in domain or domain.lower() == "localhost":
            fail(f"Invalid discovery allowlist domain: {domain}")

    config_root = config_path.parent
    schema_path = (config_root / parser.get("platform", "request-schema")).resolve(strict=True)
    taxonomy_path = (config_root / parser.get("taxonomy", "resource-taxonomy")).resolve(strict=True)
    request_schema = read_json(schema_path)
    taxonomy = read_json(taxonomy_path)

    if request_schema.get("$schema") != "https://json-schema.org/draft/2020-12/schema":
        fail("Request schema must declare JSON Schema draft 2020-12")
    dimensions = taxonomy.get("dimensions")
    if not isinstance(dimensions, dict) or set(dimensions) != EXPECTED_DIMENSIONS:
        fail("Resource taxonomy must define exactly AI_TYPE, IND, SUB and USE")

    repo_root = config_path.parents[2]
    groups = read_json(repo_root / "CATALOG" / "platform-agent-groups.json")
    group_list = groups.get("groups")
    if not isinstance(group_list, list) or len(group_list) != 6:
        fail("Platform roadmap must contain exactly six groups")
    agent_list = [
        agent
        for group in group_list
        if isinstance(group, dict)
        for agent in group.get("agents", [])
    ]
    agent_ids = [agent.get("id") for agent in agent_list]
    if len(agent_list) != 21 or len(set(agent_ids)) != 21:
        fail("Platform roadmap must contain 21 uniquely identified roles")
    if any(agent.get("status") not in {"PARTIAL", "NOT_IMPLEMENTED"} for agent in agent_list):
        fail("Each roadmap role must have an explicit PARTIAL or NOT_IMPLEMENTED status")

    return {
        "groups": len(group_list),
        "roles": len(agent_list),
        "taxonomy_dimensions": len(dimensions),
        "taxonomy_labels": sum(len(items) for items in dimensions.values()),
        "discovery_enabled": int(discovery_enabled),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config", type=Path, help="Path to the example INI")
    args = parser.parse_args()
    try:
        result = validate(args.config)
    except (ValueError, configparser.Error) as exc:
        print(f"Platform config validation failed: {exc}", file=sys.stderr)
        return 1
    print(
        "Platform config valid: "
        f"{result['groups']} groups, {result['roles']} roles, "
        f"{result['taxonomy_dimensions']} taxonomy dimensions, "
        f"{result['taxonomy_labels']} labels; "
        f"discovery_enabled={bool(result['discovery_enabled'])}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
