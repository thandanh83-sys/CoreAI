#!/usr/bin/env python3
"""Validate independent Agent/Bot Skill and Prompt resources and their registries."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOT_REGISTRY = ROOT / "agents" / "bots" / "skill-prompt-registry.json"
BOT_CATALOG = ROOT / "agents" / "bots" / "registry.json"
AGENT_REGISTRY = ROOT / "library" / "agent_systems" / "registered_agent_competency_training" / "skill-prompt-registry.json"
ID_PATTERN = re.compile(r"^[a-z0-9][a-z0-9._:-]{0,127}$")
FIELD_PATTERN = re.compile(r"^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*?)\s*$")


def fail(message: str) -> None:
    raise ValueError(message)


def load_json(path: Path) -> dict:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        fail(f"Cannot read {path.relative_to(ROOT)}: {exc}")
    if not isinstance(value, dict):
        fail(f"{path.relative_to(ROOT)} must contain a JSON object")
    return value


def scalar(raw: str):
    raw = raw.strip()
    if raw.startswith('"'):
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            return raw.strip('"')
    if raw.startswith("'") and raw.endswith("'"):
        return raw[1:-1]
    return raw


def read_frontmatter(path: Path) -> dict:
    try:
        content = path.read_text(encoding="utf-8")
    except OSError as exc:
        fail(f"Cannot read resource {path.relative_to(ROOT)}: {exc}")
    if not content.startswith("---\n"):
        fail(f"Missing YAML frontmatter: {path.relative_to(ROOT)}")
    closing = content.find("\n---", 4)
    if closing < 0:
        fail(f"Unclosed YAML frontmatter: {path.relative_to(ROOT)}")
    fields = {}
    for line in content[4:closing].splitlines():
        match = FIELD_PATTERN.match(line)
        if match:
            fields[match.group(1)] = scalar(match.group(2))
    return fields


def safe_resource_path(value: str, expected_root: str) -> Path:
    if not isinstance(value, str) or not value.startswith(expected_root + "/"):
        fail(f"Resource path must be inside {expected_root}/: {value!r}")
    path = (ROOT / value).resolve()
    if not path.is_relative_to(ROOT):
        fail(f"Resource path escapes repository: {value}")
    if not path.is_file():
        fail(f"Registered resource does not exist: {value}")
    return path


def validate_pairs(registry_path: Path, *, scope: str, bots: set[str],
                   skill_ids: set[str], prompt_ids: set[str],
                   skill_paths: set[str], prompt_paths: set[str]) -> int:
    registry = load_json(registry_path)
    entries = registry.get("entries")
    if not isinstance(entries, list) or not entries:
        fail(f"{registry_path.relative_to(ROOT)} must contain non-empty entries")
    count = 0

    for index, entry in enumerate(entries):
        label = f"{registry_path.relative_to(ROOT)} entries[{index}]"
        if not isinstance(entry, dict):
            fail(f"{label} must be an object")
        skill_id = entry.get("skillId")
        prompt_id = entry.get("promptId")
        skill_value = entry.get("skillPath")
        prompt_value = entry.get("promptPath")
        if not isinstance(skill_id, str) or not ID_PATTERN.fullmatch(skill_id):
            fail(f"{label} has an invalid skillId")
        if not isinstance(prompt_id, str) or not ID_PATTERN.fullmatch(prompt_id):
            fail(f"{label} has an invalid promptId")
        if skill_id in skill_ids:
            fail(f"Duplicate Skill ID: {skill_id}")
        if prompt_id in prompt_ids:
            fail(f"Duplicate Prompt ID: {prompt_id}")
        skill_ids.add(skill_id)
        prompt_ids.add(prompt_id)

        skill_path = safe_resource_path(skill_value, "skills")
        prompt_path = safe_resource_path(prompt_value, "prompts")
        if skill_path == prompt_path:
            fail(f"{label} must point to separate Skill and Prompt files")
        if skill_value in skill_paths or prompt_value in prompt_paths:
            fail(f"{label} reuses a resource path already assigned to another pair")
        skill_paths.add(skill_value)
        prompt_paths.add(prompt_value)

        skill = read_frontmatter(skill_path)
        prompt = read_frontmatter(prompt_path)
        expected_skill_kind = "task-bot-skill" if scope == "task_bot" else "agent-skill"
        expected_prompt_kind = "task-bot-prompt" if scope == "task_bot" else "agent-prompt"
        if skill.get("id") != skill_id or skill.get("kind") != expected_skill_kind:
            fail(f"{skill_value} frontmatter ID/kind does not match its registry")
        if prompt.get("id") != prompt_id or prompt.get("kind") != expected_prompt_kind:
            fail(f"{prompt_value} frontmatter ID/kind does not match its registry")
        if skill.get("prompt_id") != prompt_id:
            fail(f"{skill_value} does not link back to Prompt {prompt_id}")
        if prompt.get("skill_id") != skill_id:
            fail(f"{prompt_value} does not link back to Skill {skill_id}")

        if scope == "task_bot":
            bot_id = entry.get("botId")
            if bot_id not in bots:
                fail(f"{label} references unregistered task bot: {bot_id!r}")
            if skill.get("bot_id") != bot_id or prompt.get("bot_id") != bot_id:
                fail(f"{label} bot ID does not match both resource frontmatters")
            if entry.get("scope") != "task_bot":
                fail(f"{label} must declare scope=task_bot")
        else:
            agent_keys = entry.get("agentKeys")
            if not isinstance(agent_keys, list) or not agent_keys or not all(
                isinstance(key, str) and key.strip() for key in agent_keys
            ):
                fail(f"{label} must declare non-empty agentKeys")
            if entry.get("scope") not in {"shared", "specialty"}:
                fail(f"{label} must declare shared or specialty scope")
        count += 1

    return count


def validate_inventory(root_name: str, expected: set[str]) -> int:
    root = ROOT / root_name
    actual = {
        path.relative_to(ROOT).as_posix()
        for path in root.rglob("*.md")
        if path.is_file() and path.name.lower() != "readme.md"
    }
    missing = sorted(actual - expected)
    dangling = sorted(expected - actual)
    if missing or dangling:
        details = []
        if missing:
            details.append("unregistered files: " + ", ".join(missing))
        if dangling:
            details.append("missing registered files: " + ", ".join(dangling))
        fail(f"{root_name}/ inventory mismatch ({'; '.join(details)})")
    return len(actual)


def main() -> int:
    bot_catalog = load_json(BOT_CATALOG)
    bot_entries = bot_catalog.get("bots")
    if not isinstance(bot_entries, list) or not bot_entries:
        fail("agents/bots/registry.json must contain registered bots")
    bot_ids = [item.get("id") for item in bot_entries if isinstance(item, dict)]
    if len(bot_ids) != len(bot_entries) or len(set(bot_ids)) != len(bot_ids):
        fail("Task-bot registry contains invalid or duplicate bot IDs")
    bots = set(bot_ids)

    skill_ids: set[str] = set()
    prompt_ids: set[str] = set()
    skill_paths: set[str] = set()
    prompt_paths: set[str] = set()

    bot_count = validate_pairs(
        BOT_REGISTRY, scope="task_bot", bots=bots,
        skill_ids=skill_ids, prompt_ids=prompt_ids,
        skill_paths=skill_paths, prompt_paths=prompt_paths
    )
    agent_count = validate_pairs(
        AGENT_REGISTRY, scope="agent", bots=bots,
        skill_ids=skill_ids, prompt_ids=prompt_ids,
        skill_paths=skill_paths, prompt_paths=prompt_paths
    )

    skill_files = validate_inventory("skills", skill_paths)
    prompt_files = validate_inventory("prompts", prompt_paths)
    if skill_files != prompt_files:
        fail("Skill and Prompt resource counts must be paired one-to-one")

    print(
        "AI resource registries valid: "
        f"{bot_count} task-bot pairs + {agent_count} Agent pairs; "
        f"{skill_files} independent Skill files + {prompt_files} independent Prompt files; "
        "IDs, frontmatter links and registry paths verified."
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (ValueError, OSError) as exc:
        print(f"AI resource registry validation failed: {exc}", file=sys.stderr)
        raise SystemExit(1)
