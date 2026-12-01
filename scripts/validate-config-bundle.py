#!/usr/bin/env python3
"""Validate CoreAI's linked, inert example configuration profiles."""

from __future__ import annotations

import configparser
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG_DIR = ROOT / "configs" / "platform"
MASTER = CONFIG_DIR / "ai-platform.example.ini"

PROFILE_SECTIONS = {
    "providers.example.ini": {"registry", "provider.example-remote", "provider.example-local", "policy"},
    "storage.example.ini": {"persistence", "content", "cache", "object-store", "vector-store", "retention"},
    "agent-runtime.example.ini": {"registry", "orchestration", "memory", "approval"},
    "retrieval.example.ini": {"retrieval", "embeddings", "vector-search", "context"},
    "tool-policy.example.ini": {"policy", "execution", "limits"},
    "security.example.ini": {"identity", "authorization", "network", "privacy"},
    "observability.example.ini": {"logging", "metrics", "tracing", "retention"},
}

SECRET_KEY_FRAGMENTS = (
    "api_key", "apikey", "secret", "password", "access_token",
    "refresh_token", "private_key", "credential_value", "token_value",
)


def fail(message: str) -> None:
    raise ValueError(message)


def load_ini(path: Path) -> configparser.ConfigParser:
    parser = configparser.ConfigParser(interpolation=None, strict=True)
    parser.optionxform = str.lower
    try:
        with path.open("r", encoding="utf-8") as stream:
            parser.read_file(stream)
    except (OSError, configparser.Error) as exc:
        fail(f"Cannot parse {path.relative_to(ROOT)}: {exc}")
    return parser


def require_bool(parser: configparser.ConfigParser, section: str, key: str, expected: bool) -> None:
    try:
        actual = parser.getboolean(section, key)
    except (configparser.Error, ValueError) as exc:
        fail(f"Invalid boolean [{section}] {key}: {exc}")
    if actual is not expected:
        fail(f"Unsafe default: [{section}] {key} must be {str(expected).lower()}")


def validate() -> dict[str, int]:
    master = load_ini(MASTER)
    required_master_sections = {
        "platform", "profiles", "execution", "models", "storage", "discovery",
        "taxonomy", "agents", "retrieval", "tools", "security",
        "observability", "governance",
    }
    missing = required_master_sections.difference(master.sections())
    if missing:
        fail("Missing master sections: " + ", ".join(sorted(missing)))

    profile_names = {
        "providers": "providers.example.ini",
        "storage": "storage.example.ini",
        "agent-runtime": "agent-runtime.example.ini",
        "retrieval": "retrieval.example.ini",
        "tool-policy": "tool-policy.example.ini",
        "security": "security.example.ini",
        "observability": "observability.example.ini",
    }
    for key, filename in profile_names.items():
        configured = master.get("profiles", key, fallback="")
        if configured != filename:
            fail(f"[profiles] {key} must point to {filename}")
        target = (CONFIG_DIR / configured).resolve(strict=True)
        if target.parent != CONFIG_DIR.resolve():
            fail(f"Profile path escapes configs/platform: {configured}")
        profile = load_ini(target)
        missing_sections = PROFILE_SECTIONS[filename].difference(profile.sections())
        if missing_sections:
            fail(f"{filename} missing sections: " + ", ".join(sorted(missing_sections)))

        for section in profile.sections():
            for option in profile[section]:
                lowered = option.lower()
                if any(fragment in lowered for fragment in SECRET_KEY_FRAGMENTS):
                    fail(f"Secret-like configuration key is forbidden: {filename} [{section}] {option}")

    # Inert examples must not silently activate providers or privileged actions.
    providers = load_ini(CONFIG_DIR / profile_names["providers"])
    require_bool(providers, "registry", "enabled", False)
    require_bool(providers, "registry", "automatic-discovery", False)
    require_bool(providers, "registry", "automatic-failover", False)
    for section in ("provider.example-remote", "provider.example-local"):
        require_bool(providers, section, "enabled", False)

    storage = load_ini(CONFIG_DIR / profile_names["storage"])
    require_bool(storage, "object-store", "enabled", False)
    require_bool(storage, "vector-store", "enabled", False)
    require_bool(storage, "persistence", "remote-replication", False)

    agents = load_ini(CONFIG_DIR / profile_names["agent-runtime"])
    require_bool(agents, "orchestration", "autonomous-mode", False)
    require_bool(agents, "registry", "allow-source-archive-import", False)
    require_bool(agents, "registry", "allow-dynamic-unreviewed-import", False)
    require_bool(agents, "registry", "allow-unreviewed-agent-dispatch", False)

    retrieval = load_ini(CONFIG_DIR / profile_names["retrieval"])
    require_bool(retrieval, "embeddings", "enabled", False)
    require_bool(retrieval, "vector-search", "enabled", False)
    require_bool(retrieval, "retrieval", "external-retrievers", False)
    if retrieval.get("retrieval", "lexical-search") != "enabled":
        fail("Local lexical search must remain declared as enabled")
    if retrieval.get("retrieval", "knowledge-graph") != "enabled":
        fail("Local knowledge graph must remain declared as enabled")

    tools = load_ini(CONFIG_DIR / profile_names["tool-policy"])
    for key in (
        "shell-enabled", "arbitrary-code-enabled", "subprocess-enabled",
        "outbound-network-enabled", "browser-control-enabled", "external-write-enabled",
    ):
        require_bool(tools, "execution", key, False)
    require_bool(tools, "execution", "require-human-approval-for-write", True)

    security = load_ini(CONFIG_DIR / profile_names["security"])
    require_bool(security, "identity", "trust-request-actor-without-authentication", False)
    require_bool(security, "authorization", "external-write-requires-approval", True)
    require_bool(security, "network", "discovery-enabled", False)
    require_bool(security, "network", "allow-remote-code-loading", False)
    require_bool(security, "network", "allow-arbitrary-egress", False)
    require_bool(security, "privacy", "log-sensitive-payloads", False)
    require_bool(security, "privacy", "persist-raw-prompts", False)
    require_bool(security, "privacy", "persist-full-conversations", False)

    observability = load_ini(CONFIG_DIR / profile_names["observability"])
    require_bool(observability, "logging", "include-prompt-content", False)
    require_bool(observability, "logging", "include-response-content", False)
    require_bool(observability, "logging", "include-credentials", False)
    require_bool(observability, "metrics", "enabled", False)
    require_bool(observability, "tracing", "enabled", False)
    require_bool(observability, "tracing", "include-prompt-content", False)
    require_bool(observability, "tracing", "include-response-content", False)

    require_bool(master, "execution", "autonomous-mode", False)
    require_bool(master, "execution", "require-approval-for-external-write", True)
    require_bool(master, "discovery", "enabled", False)
    require_bool(master, "governance", "log-sensitive-payloads", False)

    for section, key, low, high in (
        ("execution", "max-concurrent-tasks", 1, 64),
        ("execution", "max-provider-concurrency", 1, 64),
        ("execution", "default-task-timeout-seconds", 1, 3600),
        ("governance", "max-input-bytes", 1024, 16 * 1024 * 1024),
        ("governance", "max-output-bytes", 1024, 32 * 1024 * 1024),
    ):
        value = master.getint(section, key)
        if not low <= value <= high:
            fail(f"[{section}] {key} must be between {low} and {high}")
    if master.getint("execution", "max-provider-concurrency") > master.getint("execution", "max-concurrent-tasks"):
        fail("max-provider-concurrency cannot exceed max-concurrent-tasks")

    all_files = [MASTER, *(CONFIG_DIR / name for name in PROFILE_SECTIONS)]
    for path in all_files:
        content = path.read_text(encoding="utf-8")
        if re.search(r"(?i)\b(?:sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,})\b", content):
            fail(f"Possible credential literal found in {path.relative_to(ROOT)}")

    return {"profiles": len(PROFILE_SECTIONS) + 1}


def main() -> int:
    try:
        result = validate()
    except (ValueError, configparser.Error) as exc:
        print(f"Config bundle validation failed: {exc}", file=sys.stderr)
        return 1
    print(
        "Config bundle valid: "
        f"{result['profiles']} linked INI profiles; "
        "safe-default policies verified"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
