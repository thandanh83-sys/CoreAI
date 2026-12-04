#!/usr/bin/env python3
"""Validate the primary general-agent curriculum, prompt seeds and benchmark contract."""
from __future__ import annotations
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "library" / "agent_systems" / "general_agent_competency_framework"
EXPECTED = {"domain_expertise","synthesis","collaboration","information_management",
            "psychological_communication","question_answering","reading_comprehension",
            "presentation","language","evidence_calibration","practical_execution"}

def load(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"Cannot load {path}: {exc}") from exc

def main() -> int:
    curriculum = load(BASE / "curriculum.json")
    target = curriculum.get("target", {})
    if target.get("id") != "openmind-primary" or target.get("kind") != "primary_general_purpose_master_profile":
        raise ValueError("Training scope must be only the primary general-purpose agent")
    competencies = curriculum.get("competencies", [])
    if {item.get("id") for item in competencies} != EXPECTED or len(competencies) != len(EXPECTED):
        raise ValueError("General-agent competency domains are incomplete or duplicated")
    for item in competencies:
        if not item.get("objectives") or not item.get("practice") or not item.get("assessment"):
            raise ValueError(f"Incomplete competency contract: {item.get('id')}")
    required_exclusions = {"task-bots","specialist-master-profiles","specialist-agents","models-and-AI-systems"}
    if not required_exclusions.issubset(set(target.get("excludes", []))):
        raise ValueError("Training scope must explicitly exclude bots, specialists and AI/model systems")
    prompts_path = ROOT / "library" / "foundation_models" / "general_agent_competency_prompts.jsonl"
    seen = set()
    for line_number, line in enumerate(prompts_path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        row = json.loads(line)
        if not isinstance(row.get("id"), str) or not row["id"] or row["id"] in seen:
            raise ValueError(f"Invalid or duplicate prompt id at line {line_number}")
        if row.get("category") not in EXPECTED or not isinstance(row.get("prompt"), str) or not row["prompt"].strip():
            raise ValueError(f"Invalid general-agent prompt at line {line_number}")
        seen.add(row["id"])
    if len(seen) < 20:
        raise ValueError("At least 20 general-agent training prompt seeds are required")
    benchmark = load(ROOT / "tools" / "benchmarks" / "general-agent-competency-regression-suite.json")
    ids = [item.get("id") for item in benchmark.get("benchmarks", [])]
    if benchmark.get("target") != "openmind-primary" or len(ids) != len(EXPECTED) or len(set(ids)) != len(ids):
        raise ValueError("Benchmark must contain one unique contract for each general-agent competency")
    if benchmark.get("policy", {}).get("requireHumanReview") is not True:
        raise ValueError("Human review is mandatory for generated training samples")
    print(f"OK: primary general agent only; {len(EXPECTED)} competencies; {len(seen)} prompt seeds; {len(ids)} benchmark contracts")
    return 0

if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        raise SystemExit(1)
