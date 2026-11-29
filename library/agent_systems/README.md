# Agent Systems

An agent in CoreAI is a bounded capability with a declared contract—not a license for unrestricted autonomy.

## Current components

- `agent-pipeline-orchestrator` — dispatches caller-defined specialist stages through an injected registry.
- `game-content-qa-agent` — validates supplied game content against explicit contracts.
- `host-agent` — composes reviewed playbooks, authorized handlers and bounded DAG execution.
- `local-knowledge-agent` — performs deterministic local search, graph traversal and metadata comparison.
- `needs-driven-utility-agent` — ranks configured goals and advances bounded numeric state.
- `network-policy-agent` — statically inspects supplied network-policy text.
- `task-playbook-planner` — selects reviewed playbooks and validates their dependency graphs.
- `work-item-dispatch-planner` — identifies eligible work items under explicit queue constraints.
- `workflow-graph-engine` — executes supplied DAGs with bounded concurrency and cancellation.

## Engineering rule

Every agent must declare its identity and real capabilities in its manifest, have tests for its boundary conditions, and be enabled only after review. Do not execute code from `sources/`. Do not call deterministic wrappers autonomous model agents.
