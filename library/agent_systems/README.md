# Agent Systems

Agent chuyên trách, planner, workflow scheduler và host supervisor.

## Component hiện có
- `agent-pipeline-orchestrator` — Dispatches through an injected CoreAI AgentRegistry and runs caller-defined specialist stages with isolated failures and normalized outputs.
- `game-content-qa-agent` — A deterministic QA agent that validates caller-supplied Plant, Zombie and Level JSON against supported game contracts and references.
- `host-agent` — Composes reviewed playbooks and bounded DAG execution with explicit capability authorization. Optional ScopeRouter and SafetyInvariantChecker hooks run before handlers; AuditLogger records metadata-only decisions before execution (audit append failure is fail-closed); ExperienceArchive stores scoped run metadata.
- `local-knowledge-agent` — A deterministic retrieval agent that searches caller-provided records, follows caller-provided entity relations and compares explicit metadata fields.
- `needs-driven-utility-agent` — A deterministic, provider-independent agent that ranks configurable goals, advances bounded state metrics and applies explicit interaction effects.
- `network-policy-agent` — Read-only static analysis for proxy, DNS, ad-block and privacy profiles.
- `task-playbook-planner` — Selects a reviewed task playbook by explicit intent and required capabilities, then validates and returns its dependency graph without executing it.
- `work-item-dispatch-planner` — Plans eligible issue or work-item dispatch with tracker eligibility, blockers, labels, claims, retry timing and bounded global/per-state concurrency.
- `workflow-graph-engine` — Runs provider-independent DAG workflows with dependency gates, conditional nodes, bounded concurrency, retries, timeouts and cancellation.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
