# Prompt Linter Core

Provider-independent Python components extracted and adapted from the Prompt source repository.

## Included capabilities

- Prompt task classification and technique detection.
- Core and technique-specific rubric configuration.
- Prompt error taxonomy with evidence requirements and remediation hints.
- Strict validation for structured evaluation reports.
- Decimal-based global weighted scoring with one-decimal rounding.
- An ordered 11-section rewrite contract.

## Runtime boundary

This package is deterministic local code. It does **not**:
- call Groq, OpenAI, DeepSeek, Google Gemini, or another model provider;
- require an API key or remote inference endpoint;
- connect to Supabase or another hosted database;
- download models, scripts, or dependencies at runtime.

Classification and rubric selection are directly usable. Scoring a generated report requires a report supplied by a separately implemented CoreAI reasoning/generation system. This package does not pretend that deterministic rules alone can replace model reasoning.

## CoreAI agent integration

The separate `agent/` component exposes this package through the CoreAI Agent Registry. It supports prompt classification, evaluation-contract preparation, validation/scoring of a supplied report, and listing error rules. The bridge runs the reviewed local Python file through `python-runtime-adapter`; it uses JSON over stdin/stdout and does not call a model provider. `prepareEvaluation` prepares instructions only: it does not generate the evaluation report.

## Use

From the repository root:

```python
from library.prompt_engineering.prompt_linter import (
    classify_prompt,
    get_criteria_by_type,
    calculate_final_score,
)

classification = classify_prompt("Hãy tạo bảng so sánh hai phương án")
criteria = get_criteria_by_type(classification)
```

The scoring function expects a score for every selected criterion:

```python
score = calculate_final_score(scores, criteria["main"], criteria["tech"])
```

## Source mapping

| Source concept | CoreAI location |
|---|---|
| `rules_v38.py` | `rules_v38.py` |
| `error_rules.py` | `error_rules.py` |
| `validator.py` | `validator.py` |
| API-backed orchestration in `main.py` | Not imported or activated |
| FastAPI/admin UI/database integration | Not imported or activated |

Imports inside this package are relative and remain within this package. The source snapshot under `sources/prompt-quality-evaluation/` is preserved separately for provenance.

## Tests

Run with Python's standard library:

```sh
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```

No third-party Python package is required for these tests.
