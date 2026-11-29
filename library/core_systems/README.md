# Core Systems

Core Systems provides the local runtime primitives shared by higher-level components: lifecycle, conditions, diagnostics and messaging.

## Current components

- `condition-engine` — evaluates declarative conditions over flags, knowledge IDs and typed values.
- `diagnostic-runner` — runs caller-supplied health checks and returns structured reports.
- `event-bus` — provider-independent publish/subscribe event hub.
- `lifecycle-state-machine` — enforces explicit legal state transitions.
- `local-agent-runtime` — connects local decisions, validated persistence and caller-driven ticks.
- `python-runtime-adapter` — invokes reviewed local Python bridges through bounded JSON I/O.
- `request-response-bus` — correlation-ID request/reply messaging over a supplied local transport.

These are primitives, not a distributed control plane. Each component must keep side effects explicit and test its failure behavior.
