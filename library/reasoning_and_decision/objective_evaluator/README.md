# Objective Evaluation Engine

A provider-independent evaluator adapted from Dungeon's campaign objective tracker.

The reusable core evaluates declarative conditions and optional resolver functions. The Dungeon adapter preserves the source campaign's `talk`, `lore`, `defeat_all`, `defeat` and `story` objective types.

## API

- `evaluateObjectives(objectives, context, { resolvers })` returns per-objective status, structured failures and a required-progress summary.
- Objectives may use `when` or `conditions` with the shared Condition Engine schema.
- Domain-specific types require a resolver supplied by the caller.
- `createDungeonObjectiveResolvers()` is the optional adapter for the five Dungeon objective types.

The evaluator is read-only. It does not mutate campaign state, award rewards, change flags, invoke an agent or call a model.
