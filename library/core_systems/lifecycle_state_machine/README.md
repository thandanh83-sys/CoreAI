# Lifecycle State Machine

A provider-free state-transition controller extracted from the explicit state and transition signaling pattern in Dungeon's GameManager.

Use it for agent/task lifecycles such as `idle → running → completed/failed`, with an explicit allow-list of legal transitions. It emits transition events to subscribers and rejects illegal edges without mutating the current state.

It does not manage game windows, UI, rendering, or background execution.
