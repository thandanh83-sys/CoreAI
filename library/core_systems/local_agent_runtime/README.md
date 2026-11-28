# Local Agent Runtime Coordinator

This is the integration layer that connects the Dungeon-derived components without carrying over Godot's scene/node lifecycle.

## Connected components

- `NeedsDrivenUtilityAgent` and `UtilityEngine` perform local deterministic decisions.
- `VersionedStateStore` loads/saves validated state and attempts backup recovery.
- `LifecycleStateMachine` tracks `created → initializing → ready ↔ running/paused → stopped`.

## Runtime behavior

- The host calls `initialize()`, then controls `tick(elapsedSeconds)`; no hidden timer or background loop is created.
- Offline elapsed time is capped before applying configured offline state decay.
- Interactions are explicit, allow-listed by the agent config, and saved after they change state.
- `snapshot()` returns a defensive copy. The caller remains responsible for deciding what the selected action should actually do.

No network, model provider, database SDK, remote scripts or automatic action execution is involved.
