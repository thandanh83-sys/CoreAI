# Governance Plane

## Local foundations

- `scope_router` evaluates trusted-principal scope, intent and capability allow/deny rules. Missing rules fail closed and explicit deny overrides allow.
- `safety_invariant_checker` checks denied capabilities, payload bounds, write approval and network hostname allowlists. It does not execute actions and is not a process sandbox or firewall.
- `audit_logger` writes allowlisted event metadata to a local append-only JSON journal with a SHA-256 hash chain. The chain detects accidental edits but is not a digital signature or tamper-proof remote audit service.
- `HostAgent` can optionally inject all three components: ScopeRouter and SafetyInvariantChecker run before handlers, while AuditLogger records metadata-only preflight and execution decisions. A failed pre-execution audit append blocks the DAG.
- `schemas/goal-contract.schema.json` defines a scoped goal contract with owner identity, capability policy, autonomy bounds, expiry and an Ed25519 signature envelope. Schema validation does not verify the signature.

## Required host sequence

1. Authenticate the caller at a trusted gateway and construct the principal.
2. Verify the goal-contract signature against a trusted key registry and enforce its expiry.
3. Bind the principal to an authorized scope.
4. Route the task through ScopeRouter using the host-derived principal scope.
5. Authorize each capability and verify write/approval-required steps through trusted host callbacks.
6. Check action metadata and serialized input size through SafetyInvariantChecker.
7. Append minimal audit decisions through AuditLogger. If the pre-execution append fails, HostAgent refuses to start the DAG.
8. Execute a handler only after every required preflight allows it.

A client-provided scope, role, approval flag or signature string is not proof of authorization. HostAgent does not verify the signed goal-contract schema; signature verification, expiry checks and principal construction remain trusted-host responsibilities.

## Audit data policy

The audit API accepts normalized identifiers and controlled decision codes only. It rejects free-form payloads. Protect its file path and backups using host filesystem permissions; rotate/export only with a reviewed procedure. Hash chaining does not protect against an attacker who can rewrite the entire log and recompute all hashes.

## Not implemented

There is no external oversight service, signature verifier, approval service, OS/container sandbox, secret manager, PII redactor or distributed immutable audit backend in this change. These local modules are foundations, not a complete production Governance Plane.
