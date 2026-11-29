# External Agent Adapters

Protocol adapters for explicitly registered external agents.

- `external_agent_adapter/`: scoped, read-only envelope validation and response normalization through host-injected transport/authorization.

No adapter in this folder discovers endpoints, reads secrets, or performs unrestricted network access. The host transport must enforce egress allowlists, TLS, timeout/cancellation, tenant isolation and credential handling.
