# Needs-Driven Utility Agent

A configurable local agent adapted from the pet Utility AI foundation in `Dungeon/pet/`. The pet-specific names and Godot lifecycle were not made part of the reusable agent contract.

## Required configuration

```js
const config = {
  decisionThreshold: 48,
  idleAction: "idle",
  goals: [
    { id: "restore-focus", action: "take-break", metric: "focus", threshold: 48, weight: 1.2 },
    { id: "restore-energy", action: "rest", metric: "energy", threshold: 45, weight: 1.0 }
  ],
  decayPerHour: { focus: 8, energy: 5 },
  offlineDecayMultiplier: 0.45,
  interactions: {
    "take-break": { effects: { focus: 18, energy: -3 } },
    rest: { effects: { energy: 24 } }
  }
};
```

## Capabilities

- `rankNeeds({ state, config })`: sorted goal/action candidates with score details.
- `decideNextAction({ state, config })`: selected action, selected candidate and ranking.
- `advanceState({ state, config, elapsedSeconds, offline })`: returns a new state with configured time-based decay.
- `applyInteraction({ state, config, action, nowUnix })`: applies only configured numeric effects and returns a new state.
- `capOfflineTime({ lastSeenUnix, nowUnix, maxOfflineHours })`: limits offline elapsed time.

State and configuration are supplied by the caller. The agent does not own a database, run a background loop, perform external side effects, or call an AI API. A runtime coordinator can schedule these pure methods and decide when to persist snapshots.
