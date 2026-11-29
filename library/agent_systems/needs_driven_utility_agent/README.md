# Needs-Driven Utility Agent

A configurable, provider-independent agent adapted from the pet Utility AI foundation in `Dungeon/pet/`. The reusable contract keeps domain-specific pet names and Godot lifecycle details out of the library.

## Capabilities

- `rankNeeds({ state, config })` — ranks configured goal/action candidates.
- `decideNextAction({ state, config })` — returns the selected action and ranking.
- `advanceState({ state, config, elapsedSeconds, offline })` — applies bounded time-based decay.
- `applyInteraction({ state, config, action, nowUnix })` — applies configured numeric effects.
- `capOfflineTime({ lastSeenUnix, nowUnix, maxOfflineHours })` — caps elapsed offline time.

State, configuration and scheduling belong to the caller. The agent does not own a database, run a background loop, perform external side effects or call an AI API.
