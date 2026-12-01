# OpenMind capability extension starter

This directory contains an executable, deliberately limited starter module. It is not a production business integration and does not grant access to external systems.

## Included capability

- `openmind.text.inspect`: read-only inspection of caller-provided text; returns character, word and byte counts, never returns the source text.
- Enforces a 16 KiB UTF-8 input limit.
- Requires an authenticated principal and, by default, a tenant ID.
- Has no shell, filesystem, SQL, arbitrary network, package-installation or code-execution capability.
- Contains no write capability; `verifyApproval()` always denies.

## Provisioning

Copy this directory to the separately controlled extension directory and mount its `index.mjs` at the path configured by `OPENMIND_CAPABILITY_MODULE`. Keep the module outside the repository in production and restrict write access to deployment administrators.

The host adapter still requires a real HTTPS approval verification service for approved-plan execution. The starter does not implement that service and does not make external actions executable.

## Extending safely

Add one narrowly scoped handler at a time. For every handler, add:
- An exact capability name and matching `read` or `write` policy.
- Principal and tenant-scoped authorization, including resource ownership.
- Argument schema validation, byte limits, timeout and AbortSignal handling.
- For writes, a one-time, short-lived approval bound to principal, tenant, request ID, plan request ID, goal digest and exact plan digest.
- Unit and integration tests against isolated downstream services.
- Audit coverage for allow, deny, failure and completion.

Do not add generic shell, SQL, filesystem, arbitrary URL or source-code execution handlers. Do not treat model-generated instructions as authorization.

## Test

From the repository root:

```sh
node --test deploy/capability-extension-template/index.test.mjs
```
