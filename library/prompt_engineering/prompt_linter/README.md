# Prompt Linter Core

Provider-independent Python components extracted and adapted from the Prompt source repository.

## Included capabilities

- Prompt task classification and technique detection.
- Core and technique-specific rubric configuration.
- Prompt error taxonomy with evidence requirements and remediation hints.
- Strict validation for structured evaluation reports.
- Decimal-based weighted scoring with one-decimal rounding.
- An ordered 11-section rewrite contract.

## Runtime boundary

This package is deterministic local code. It does not call model providers, require API keys, connect to hosted databases, or download models and dependencies at runtime.

Classification and rubric selection are directly usable. Scoring requires a report supplied by a separately implemented generation/evaluation system. Rules alone are not a substitute for model reasoning.

The CoreAI agent facade invokes the reviewed local Python package through `python-runtime-adapter`, using JSON over stdin/stdout. `prepareEvaluation` prepares instructions; it does not generate a report.

## Source mapping

| Source concept | CoreAI location |
|---|---|
| `rules_v38.py` | `rules_v38.py` |
| `error_rules.py` | `error_rules.py` |
| `validator.py` | `validator.py` |
| API-backed orchestration | Not imported or activated |
| FastAPI/admin UI/database integration | Not imported or activated |

Run tests:

```bash
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```

The source snapshot remains separately preserved under `sources/prompt-quality-evaluation/`.
