# Governance Components

These components provide local policy checks before host-injected actions. They are foundations, not a complete identity or security platform.

- `scope_router/` — default-deny matching for scope, principal, intent and capability.
- `safety_invariant_checker/` — action preflight for denied capabilities, payload bounds, write approval metadata and network hostname allowlists.
- `audit_logger/` — append-only local metadata journal with a SHA-256 hash chain.

The host must authenticate callers, bind scope IDs to trusted identity, verify approval decisions and protect audit files and backups. A hash chain is not a digital signature or a tamper-proof remote ledger.
