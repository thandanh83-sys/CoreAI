# Governance Components

Local policy foundations used before host-injected actions. These modules do not authenticate principals, issue approvals or sandbox code.

- `scope_router/`: default-deny scope, principal, intent and capability matching.
- `safety_invariant_checker/`: declarative action preflight, payload bounds, write approval check and network hostname allowlist.
- `audit_logger/`: metadata-only append journal with a SHA-256 hash chain.

The host must authenticate the caller, bind scope IDs to trusted identity, verify goal signatures and approval decisions, and protect audit files/backups.
