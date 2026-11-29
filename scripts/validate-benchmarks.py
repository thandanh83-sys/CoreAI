#!/usr/bin/env python3
"""Validate the reference-only CoreAI foundation benchmark registry."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / "tools" / "benchmarks" / "foundation-regression-suite.json"
ID = re.compile(r"^[a-z0-9][a-z0-9._:-]{0,127}$")
ALLOWED_METRICS = {"pass_rate"}


def fail(message: str) -> None:
    print(f"FAIL: {message}", file=sys.stderr)
    raise SystemExit(1)


def main() -> int:
    try:
        data = json.loads(CATALOG.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        fail(f"cannot read benchmark catalog: {exc}")

    if not isinstance(data, dict) or data.get("schemaVersion") != 1:
        fail("schemaVersion must equal 1")
    if not ID.fullmatch(str(data.get("id", ""))):
        fail("catalog id is invalid")
    benchmarks = data.get("benchmarks")
    if not isinstance(benchmarks, list) or not benchmarks:
        fail("benchmarks must be a non-empty array")

    seen: set[str] = set()
    for item in benchmarks:
        if not isinstance(item, dict):
            fail("each benchmark must be an object")
        benchmark_id = item.get("id")
        if not isinstance(benchmark_id, str) or not ID.fullmatch(benchmark_id):
            fail("benchmark ID is invalid")
        if benchmark_id in seen:
            fail(f"duplicate benchmark ID: {benchmark_id}")
        seen.add(benchmark_id)
        if not isinstance(item.get("description"), str) or not item["description"].strip():
            fail(f"description is required for {benchmark_id}")
        if item.get("metric") not in ALLOWED_METRICS:
            fail(f"unsupported metric for {benchmark_id}")
        score = item.get("minimumScore")
        if not isinstance(score, (int, float)) or isinstance(score, bool) or not 0 <= score <= 1:
            fail(f"minimumScore must be between 0 and 1 for {benchmark_id}")

    policy = data.get("policy")
    if not isinstance(policy, dict):
        fail("policy must be an object")
    if policy.get("requireHumanReview") is not True:
        fail("human review must remain required")
    if policy.get("automaticMerge") is not False or policy.get("repositoryWrites") is not False:
        fail("automatic merge and repository writes must remain disabled")
    if policy.get("runnerMustBeSandboxedByHost") is not True:
        fail("benchmark runners must be sandboxed by the trusted host")

    print(f"OK: {len(benchmarks)} benchmark contracts validated")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
