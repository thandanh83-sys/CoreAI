# Prompt Quality Evaluation — Source Snapshot

- Upstream repository: https://github.com/thandanh83-sys/Prompt
- Branch reviewed: `main`
- Source commit: `b7d73c10b95bd5359ace43fb0f4505da8e114cc5`
- Snapshot scope: 6 selected files — source backend, deterministic rule/validation modules, requirements and source tests.
- License: chưa xác minh từ metadata đã kiểm tra; không tự suy đoán quyền tái phân phối.
- Local folder name describes the function studied, not the upstream repository identity.

## Nội dung

- `rules_v38.py`: task classification, technique detection, rubric catalog and rewrite contract.
- `error_rules.py`: structured error taxonomy, severity and correction hints.
- `validator.py`: report validation, evidence checks and weighted scoring.
- `main.py`: retained for source study only; provider/backend/database integrations are not activated.
- `requirements.txt`: source dependency declaration only; it is not installed by CoreAI.
- `tests/test_validator.py`: upstream test reference.

CoreAI's provider-independent adaptation is maintained under `library/prompt_engineering/prompt_linter/`. The source backend is not imported or executed. See [Prompt Quality Source Review](../../docs/PROMPT_QUALITY_SOURCE_REVIEW.md).
