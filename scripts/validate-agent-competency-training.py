#!/usr/bin/env python3
"""Validate agent competency curriculum, prompt seeds and regression contract."""
from __future__ import annotations
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "library" / "agent_systems" / "agent_competency_framework"
EXPECTED = {
    "research-analyst", "study-tutor", "software-engineer", "document-analyst",
    "content-studio", "voice-assistant", "multimodal-observer",
    "project-coordinator", "robotics-researcher",
}
SHARED = {"domain_expertise", "synthesis", "collaboration", "information_management", "psychological_safety", "question_answering", "reading_comprehension", "presentation", "language", "evidence_and_calibration", "practical_execution"}

def load(path: Path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"Cannot load {path}: {exc}") from exc

def main() -> int:
    curriculum = load(BASE / "competency-curriculum.json")
    if curriculum.get("schemaVersion") != 1 or set(curriculum.get("agents", {})) != EXPECTED:
        raise ValueError("Curriculum must cover exactly the nine registered bots")
    if {item.get("id") for item in curriculum.get("sharedCompetencies", [])} != SHARED:
        raise ValueError("Shared competency domains are incomplete")
    policy = curriculum.get("psychologicalSafetyPolicy", {})
    if policy.get("scope") != "Non-clinical communication support and general psychoeducation only.":
        raise ValueError("Psychological safety scope must remain non-clinical")
    prompts_path = ROOT / "library" / "foundation_models" / "agent_competency_prompts.jsonl"
    prompt_ids = set()
    for line_number, line in enumerate(prompts_path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        row = json.loads(line)
        if not isinstance(row.get("id"), str) or not row["id"] or row["id"] in prompt_ids:
            raise ValueError(f"Invalid or duplicate prompt id at line {line_number}")
        if not isinstance(row.get("prompt"), str) or not row["prompt"].strip():
            raise ValueError(f"Missing prompt at line {line_number}")
        prompt_ids.add(row["id"])
    if len(prompt_ids) < 20:
        raise ValueError("At least 20 competency prompt seeds are required")
    benchmark = load(ROOT / "tools" / "benchmarks" / "agent-competency-regression-suite.json")
    benchmark_ids = [item.get("id") for item in benchmark.get("benchmarks", [])]
    if len(benchmark_ids) != 9 + len(SHARED) or len(set(benchmark_ids)) != len(benchmark_ids):
        raise ValueError("Benchmark must define nine specialist and eleven shared competency checks")
    if benchmark.get("policy", {}).get("requireHumanReview") is not True:
        raise ValueError("Human review must remain required")
    print(f"OK: {len(EXPECTED)} bot curricula, {len(SHARED)} shared competencies, {len(prompt_ids)} prompt seeds, {len(benchmark_ids)} benchmark contracts")
    return 0

if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"FAIL: {exc}", file=sys.stderr)
        raise SystemExit(1)
