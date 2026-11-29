# Condition Evaluation Engine

A deterministic, provider-independent evaluator extracted from Dungeon's portal, NPC interaction and campaign objective checks.

## API

- `evaluateConditions(conditions, context)` returns `{ matched, failures }`.
- `matchesConditions(conditions, context)` returns a boolean.
- `evaluateGate(requirements, context)` returns unlock status, missing flags/knowledge and structured failures.

Supported fields: `allFlags`, `anyFlags`, `noneFlags`, `allKnowledge`, `anyKnowledge`, `equals`, `minimum`, `maximum` and `noActiveChallenges`.

The engine is pure and read-only. It does not mutate state, load records, call a model or access the network.
