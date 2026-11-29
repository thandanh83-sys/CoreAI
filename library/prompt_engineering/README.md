# Prompt Engineering

Prompt Engineering defines message contracts and evaluates prompt quality. It does not imply that a model is connected.

## Current components

- `agent-contract-builder` — builds provider-neutral message contracts and validates structured JSON output.
- `prompt-linter-agent` — CoreAI agent facade for prompt classification, evaluation-contract preparation and supplied-report validation.
- `prompt-linter-core` — deterministic Python rules for prompt classification, rubric selection, error taxonomy, report validation and weighted scoring.

The linter can prepare an evaluation contract; it does not generate the evaluation report. Model-backed evaluation requires a separately implemented and reviewed reasoning system.
