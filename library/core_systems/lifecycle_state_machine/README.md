# Lifecycle State Machine

A provider-free state-transition controller extracted from the explicit state and transition pattern in Dungeon's GameManager.

Use it for lifecycles such as `idle → running → completed/failed`. Legal transitions are declared explicitly; subscribers receive accepted transitions, while illegal edges are rejected without changing the current state.

It does not manage windows, rendering, background execution or application scheduling. Those remain host responsibilities.
