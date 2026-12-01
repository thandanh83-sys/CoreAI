# OpenMind reviewed capability module contract

This directory is a contract, not a pre-authorized set of actions. Create the deployment-specific `index.mjs` outside the repository and mount it at `OPENMIND_CAPABILITY_MODULE`. Do not add shell, arbitrary filesystem, arbitrary network, package installation, source-code execution or unrestricted database handlers.

The module must export:

```js
export async function createCapabilities({env}) {
  return {
    capabilityHandlers: new Map(),
    capabilityPolicies: new Map(),
    authorizeCapability: async ({principal, capability, capabilityPolicy}) => false,
    verifyApproval: async () => false,
    checkReady: async () => ({ok: false, code: "CAPABILITIES_NOT_CONFIGURED"}),
    runtimeOptions: {},
    async close() {}
  };
}
```

The empty maps and deny decisions above describe the fail-closed shape only. They are not a usable execution module. Replace them only with explicitly reviewed capability names and handlers for the actual deployment.

## Required invariants

- Every capability key has exactly one handler and one policy with `effect: "read"` or `effect: "write"`.
- `authorizeCapability` validates the authenticated principal, tenant, resource ownership, capability, policy and current approval state. Missing data means deny.
- `verifyApproval` validates per-step approval when the playbook requires it.
- `checkReady` checks every real downstream service and returns `{ok:true}` only when all required handlers and dependencies are usable.
- Handlers accept a bounded timeout and AbortSignal, validate every argument, apply tenant-scoped queries and return structured results. They never execute instructions returned by a model.
- Write handlers require explicit, short-lived, one-time approval bound to principal, tenant, request ID, plan request ID, goal digest and exact plan digest.
- Never log credentials, raw secrets or unnecessary personal data. Emit audit events for allow, deny, failure and completion.
- Use separate least-privilege service identities per downstream system. Never reuse the PostgreSQL migration administrator credential.
- Do not expose generic tools that let the model choose arbitrary URLs, filesystem paths, SQL, shell commands or code.

Run capability-specific unit and integration tests against isolated test services before mounting the module in production.
