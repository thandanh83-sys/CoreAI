# Local Agent Runtime Coordinator

An integration layer connecting Dungeon-derived local components without carrying over Godot's scene or node lifecycle.

## Connected foundations

- NeedsDrivenUtilityAgent and UtilityEngine for deterministic local decisions.
- VersionedStateStore for validated state loading, saving and backup recovery.
- LifecycleStateMachine for explicit runtime state.

## Runtime contract

The host calls `initialize()` and then controls `tick(elapsedSeconds)`. No hidden timer or background loop is created. Offline elapsed time is capped before configured decay is applied. Interactions are allow-listed by configuration and persisted after state changes. `snapshot()` returns a defensive copy.

The caller decides what a selected action means. This coordinator does not call a model, access a network, or execute arbitrary actions.
