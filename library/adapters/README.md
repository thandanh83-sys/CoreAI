# Adapters

Adapters define the seam between CoreAI and systems owned by the host. They should make transport, authorization and data contracts explicit rather than hiding network behavior inside domain logic.

## Current component

- `external_agent_adapter/` — validates scoped, read-only request/response envelopes through transport and authorization supplied by the host.

No adapter here discovers endpoints, reads secrets or grants unrestricted network access. The host is responsible for egress allowlists, TLS, timeouts, cancellation, tenant isolation and credential handling.
