# Condition Evaluation Engine

A deterministic, provider-independent condition evaluator extracted from Dungeon's portal, NPC interaction and campaign objective checks.

## API

- `evaluateConditions(conditions, context)` returns `{ matched, failures }`.
- `matchesConditions(conditions, context)` returns a boolean.
- `evaluateGate(requirements, context)` returns unlock status, missing flags/knowledge and structured failures.

Supported fields: `allFlags`, `anyFlags`, `noneFlags`, `allKnowledge`, `anyKnowledge`, `equals`, `minimum`, `maximum`, and `noActiveChallenges`.

Example:

```js
const result = evaluateConditions(
  { allFlags: ["met-guide"], anyKnowledge: ["map-a", "map-b"], minimum: { trust: 2 } },
  { flags: ["met-guide"], knowledge: ["map-b"], values: { trust: 3 } }
);
```

The engine is pure and read-only: it does not mutate state, load data, call a model, or access the network.
