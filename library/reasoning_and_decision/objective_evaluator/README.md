# Objective Evaluation Engine

A provider-independent objective evaluator adapted from Dungeon's campaign objective tracker. The reusable core evaluates declarative conditions and optional resolver functions; the explicit Dungeon adapter preserves the source campaign's `talk`, `lore`, `defeat_all`, `defeat` and `story` objective types.

## API

- `evaluateObjectives(objectives, context, { resolvers })` returns per-objective status, structured failures and a required-progress summary.
- Objectives may use `when` or `conditions` with the shared Condition Engine schema.
- Domain-specific objective types are supported only when the caller supplies a resolver.
- `createDungeonObjectiveResolvers()` is an optional adapter for the five objective types in the Dungeon source.

The evaluator is read-only. It does not mutate campaign state, award rewards, change flags, invoke an agent or call a model.
