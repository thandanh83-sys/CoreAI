#!/usr/bin/env python3
"""Generate, review and validate OM-0 training samples from local open-weight teachers.

This tool calls only a loopback Ollama server. It never calls proprietary cloud APIs,
downloads model weights, or treats unreviewed model output as training data.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import tempfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = REPOSITORY_ROOT / "CATALOG" / "index.json"
DEFAULT_PROMPTS = Path(__file__).with_name("teacher_prompts.jsonl")
MAX_RESPONSE_CHARS = 40_000
SYSTEM_INSTRUCTION = (
    "You are creating one supervised training example for an experimental Vietnamese-first "
    "language model. Answer the user's task directly and accurately. Use original wording; "
    "do not quote books, articles, song lyrics, or other copyrighted passages. Do not reveal "
    "private chain-of-thought; provide only a concise explanation or verifiable steps when useful. "
    "When the prompt provides a context, use only that context and state when it is insufficient. "
    "Do not invent citations, sources, dates, or facts. Keep the answer suitable for general education."
)


def load_teacher_registry(catalog_path: Path = CATALOG_PATH) -> dict[str, dict[str, Any]]:
    try:
        catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise RuntimeError(f"Cannot read teacher registry {catalog_path}: {error}") from error
    entries = catalog.get("teacher_models")
    if not isinstance(entries, list):
        raise ValueError("CATALOG/index.json must define teacher_models")
    registry: dict[str, dict[str, Any]] = {}
    blocked_markers = ("openai", "chatgpt", "gemini", "google", "claude", "anthropic")
    required = ("id", "name", "provider", "model_tag", "weight_license", "license_url", "model_card_url")
    for item in entries:
        if not isinstance(item, dict):
            raise ValueError("Every teacher model entry must be an object")
        if any(not isinstance(item.get(field), str) or not item[field].strip() for field in required):
            raise ValueError("Teacher model entries require id, name, provider, model_tag and license provenance")
        teacher_id = item["id"]
        normalized = teacher_id.lower()
        if any(marker in normalized for marker in blocked_markers):
            raise ValueError(f"Proprietary teacher source is not allowed: {teacher_id}")
        if item["provider"] != "ollama-local":
            raise ValueError(f"Teacher {teacher_id} must use the local Ollama backend")
        if item.get("distillation_allowed") is not True:
            raise ValueError(f"Teacher {teacher_id} is not approved for this training pipeline")
        if teacher_id in registry:
            raise ValueError(f"Duplicate teacher id: {teacher_id}")
        registry[teacher_id] = item
    return registry


def validate_ollama_base_url(value: str) -> str:
    parsed = urlparse(value)
    if (
        parsed.scheme != "http"
        or parsed.hostname not in {"127.0.0.1", "localhost", "::1"}
        or parsed.username
        or parsed.password
        or parsed.path not in ("", "/")
        or parsed.query
        or parsed.fragment
    ):
        raise ValueError("Teacher generation is restricted to a local loopback Ollama URL")
    return value.rstrip("/")


def read_prompts(path: Path) -> list[dict[str, str]]:
    if not path.is_file():
        raise FileNotFoundError(f"Prompt file does not exist: {path}")
    prompts: list[dict[str, str]] = []
    seen_ids: set[str] = set()
    with path.open("r", encoding="utf-8") as handle:
        for line_number, line in enumerate(handle, start=1):
            if not line.strip():
                continue
            try:
                item = json.loads(line)
            except json.JSONDecodeError as error:
                raise ValueError(f"{path}:{line_number}: invalid JSON: {error}") from error
            if not isinstance(item, dict):
                raise ValueError(f"{path}:{line_number}: prompt must be a JSON object")
            prompt_id, prompt, category = item.get("id"), item.get("prompt"), item.get("category", "general")
            if not isinstance(prompt_id, str) or not prompt_id.strip():
                raise ValueError(f"{path}:{line_number}: prompt id is required")
            if not isinstance(prompt, str) or not prompt.strip():
                raise ValueError(f"{path}:{line_number}: prompt text is required")
            if not isinstance(category, str):
                raise ValueError(f"{path}:{line_number}: category must be text")
            if prompt_id in seen_ids:
                raise ValueError(f"{path}:{line_number}: duplicate prompt id {prompt_id}")
            clean_id = prompt_id.strip()
            prompts.append({"id": clean_id, "prompt": prompt.strip(), "category": category.strip()})
            seen_ids.add(clean_id)
    if not prompts:
        raise ValueError("No training prompts were found")
    return prompts


def _read_existing_ids(path: Path) -> set[str]:
    ids: set[str] = set()
    if not path.exists():
        return ids
    with path.open("r", encoding="utf-8") as handle:
        for line_number, line in enumerate(handle, start=1):
            if not line.strip():
                continue
            try:
                item = json.loads(line)
            except json.JSONDecodeError as error:
                raise ValueError(f"{path}:{line_number}: existing output is invalid JSONL") from error
            if isinstance(item, dict):
                for key in ("id", "request_key_hash"):
                    if isinstance(item.get(key), str):
                        ids.add(item[key])
    return ids


def _request_teacher(
    base_url: str,
    model_tag: str,
    prompt: str,
    *,
    timeout: int,
    temperature: float,
    max_tokens: int,
) -> str:
    payload = {
        "model": model_tag,
        "stream": False,
        "messages": [
            {"role": "system", "content": SYSTEM_INSTRUCTION},
            {"role": "user", "content": prompt},
        ],
        "options": {"temperature": temperature, "top_p": 0.9, "num_predict": max_tokens},
    }
    request = Request(
        base_url + "/api/chat",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urlopen(request, timeout=timeout) as response:
            result = json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")[:1000]
        raise RuntimeError(f"Ollama returned HTTP {error.code}: {detail}") from error
    except (URLError, TimeoutError, json.JSONDecodeError) as error:
        raise RuntimeError(f"Cannot reach local Ollama teacher: {error}") from error

    message = result.get("message") if isinstance(result, dict) else None
    content = message.get("content") if isinstance(message, dict) else None
    if not isinstance(content, str):
        raise RuntimeError("Ollama response did not contain message.content")
    content = re.sub(r"<think>.*?</think>", "", content, flags=re.IGNORECASE | re.DOTALL)
    content = content.replace("</think>", "").strip()
    if not content:
        raise RuntimeError("Teacher returned an empty answer after filtering")
    if len(content) > MAX_RESPONSE_CHARS:
        raise RuntimeError("Teacher answer exceeded the maximum sample length")
    return content


def generate_samples(args) -> int:
    base_url = validate_ollama_base_url(args.base_url)
    registry = load_teacher_registry()
    prompts = read_prompts(Path(args.prompts))
    requested = (
        [part.strip() for part in args.models.split(",") if part.strip()]
        if args.models
        else [key for key, value in registry.items() if value.get("suggested") and value.get("enabled")]
    )
    if not requested:
        raise ValueError("No teacher models selected")
    unknown = [teacher_id for teacher_id in requested if teacher_id not in registry]
    if unknown:
        raise ValueError("Unknown or disallowed teacher ids: " + ", ".join(unknown))
    profiles = [registry[teacher_id] for teacher_id in requested]
    if args.limit:
        prompts = prompts[:args.limit]

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if output_path.exists() and not args.append:
        raise FileExistsError(f"{output_path} already exists; use --append or choose another output path")
    seen = _read_existing_ids(output_path)
    generated = 0

    with output_path.open("a", encoding="utf-8") as handle:
        for profile in profiles:
            for task in prompts:
                request_key = f"{profile['id']}:{task['id']}"
                request_key_hash = hashlib.sha256(request_key.encode("utf-8")).hexdigest()
                if request_key_hash in seen:
                    continue
                response = _request_teacher(
                    base_url, profile["model_tag"], task["prompt"],
                    timeout=args.timeout, temperature=args.temperature, max_tokens=args.max_tokens,
                )
                record_id = hashlib.sha256(
                    (request_key + "\n" + response.strip()).encode("utf-8")
                ).hexdigest()[:20]
                record = {
                    "format_version": 1,
                    "id": record_id,
                    "request_key_hash": request_key_hash,
                    "task_id": task["id"],
                    "category": task["category"],
                    "prompt": task["prompt"],
                    "response": response,
                    "review_status": "pending",
                    "reviewed_by": None,
                    "reviewed_at": None,
                    "provenance": {
                        "source_kind": "local-open-weights-teacher",
                        "provider": "ollama-local",
                        "teacher_id": profile["id"],
                        "teacher_name": profile["name"],
                        "model_tag": profile["model_tag"],
                        "weight_license": profile["weight_license"],
                        "license_url": profile["license_url"],
                        "model_card_url": profile["model_card_url"],
                        "library_url": profile.get("library_url"),
                        "generated_at": datetime.now(timezone.utc).isoformat(),
                        "generation": {"temperature": args.temperature, "top_p": 0.9, "max_tokens": args.max_tokens},
                    },
                }
                handle.write(json.dumps(record, ensure_ascii=False) + "\n")
                handle.flush()
                seen.add(request_key_hash)
                seen.add(record_id)
                generated += 1
                print(f"pending review: {task['id']} <- {profile['id']} [{record_id}]")
    print(f"Generated {generated} new samples. All samples are pending review: {output_path}")
    return generated


def review_dataset(path: Path, sample_ids: set[str], decision: str, reviewer: str) -> int:
    if decision not in {"approved", "rejected"}:
        raise ValueError("decision must be approved or rejected")
    if not reviewer.strip():
        raise ValueError("reviewer must not be empty")
    if not sample_ids:
        raise ValueError("at least one sample id is required")
    if not path.is_file():
        raise FileNotFoundError(path)

    rows: list[dict[str, Any]] = []
    matched: set[str] = set()
    with path.open("r", encoding="utf-8") as handle:
        for line_number, line in enumerate(handle, start=1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError as error:
                raise ValueError(f"{path}:{line_number}: invalid JSONL") from error
            if not isinstance(row, dict):
                raise ValueError(f"{path}:{line_number}: expected a JSON object")
            if row.get("id") in sample_ids:
                if row.get("review_status") != "pending":
                    raise ValueError(f"{row.get('id')} is not pending review")
                row["review_status"] = decision
                row["reviewed_by"] = reviewer.strip()
                row["reviewed_at"] = datetime.now(timezone.utc).isoformat()
                matched.add(row["id"])
            rows.append(row)

    missing = sample_ids - matched
    if missing:
        raise ValueError("Sample ids not found: " + ", ".join(sorted(missing)))

    with tempfile.NamedTemporaryFile(
        "w", encoding="utf-8", dir=path.parent, prefix=path.name + ".", suffix=".tmp", delete=False
    ) as temporary:
        temporary_path = Path(temporary.name)
        for row in rows:
            temporary.write(json.dumps(row, ensure_ascii=False) + "\n")
    temporary_path.replace(path)
    return len(matched)


def dataset_summary(path: Path) -> dict[str, Any]:
    counts: Counter[str] = Counter()
    teachers: Counter[str] = Counter()
    pending_ids: list[str] = []
    with path.open("r", encoding="utf-8") as handle:
        for line_number, line in enumerate(handle, start=1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError as error:
                raise ValueError(f"{path}:{line_number}: invalid JSONL") from error
            if not isinstance(row, dict):
                raise ValueError(f"{path}:{line_number}: expected a JSON object")
            status = row.get("review_status", "unknown")
            counts[status] += 1
            provenance = row.get("provenance") or {}
            teachers[str(provenance.get("teacher_id", "unknown"))] += 1
            if status == "pending":
                pending_ids.append(str(row.get("id", "missing-id")))
    return {
        "total": sum(counts.values()),
        "review_status": dict(counts),
        "teacher_counts": dict(teachers),
        "pending_ids": pending_ids,
    }


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Local open-weight teacher data pipeline for OpenMind OM-0")
    commands = parser.add_subparsers(dest="command", required=True)

    generate = commands.add_parser("generate", help="Generate pending-review samples through loopback Ollama")
    generate.add_argument("--prompts", default=str(DEFAULT_PROMPTS))
    generate.add_argument("--output", required=True)
    generate.add_argument("--models", help="Comma-separated teacher ids from CATALOG/index.json")
    generate.add_argument("--base-url", default="http://127.0.0.1:11434")
    generate.add_argument("--timeout", type=int, default=300)
    generate.add_argument("--temperature", type=float, default=0.3)
    generate.add_argument("--max-tokens", type=int, default=512)
    generate.add_argument("--limit", type=int, default=0)
    generate.add_argument("--append", action="store_true")
    generate.set_defaults(handler=generate_samples)

    review = commands.add_parser("review", help="Approve or reject specific samples after human inspection")
    review.add_argument("--input", required=True)
    review.add_argument("--ids", required=True, help="Comma-separated sample ids printed by generate/summary")
    review.add_argument("--decision", choices=("approved", "rejected"), required=True)
    review.add_argument("--reviewed-by", required=True)
    def run_review(args):
        sample_ids = {part.strip() for part in args.ids.split(",") if part.strip()}
        changed = review_dataset(Path(args.input), sample_ids, args.decision, args.reviewed_by)
        print(f"Updated {changed} samples.")
    review.set_defaults(handler=run_review)

    summary = commands.add_parser("summary", help="Show dataset review counts and pending sample ids")
    summary.add_argument("--input", required=True)
    summary.set_defaults(handler=lambda args: print(json.dumps(
        dataset_summary(Path(args.input)), ensure_ascii=False, indent=2
    )))
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    if getattr(args, "timeout", 1) < 1:
        raise SystemExit("--timeout must be positive")
    if getattr(args, "max_tokens", 1) < 1:
        raise SystemExit("--max-tokens must be positive")
    if getattr(args, "limit", 0) < 0:
        raise SystemExit("--limit cannot be negative")
    if hasattr(args, "temperature") and not 0 <= args.temperature <= 2:
        raise SystemExit("--temperature must be between 0 and 2")
    args.handler(args)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (FileNotFoundError, FileExistsError, RuntimeError, ValueError) as error:
        print(f"error: {error}", file=sys.stderr)
        raise SystemExit(1)
