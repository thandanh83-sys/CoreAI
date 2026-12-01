# Unified Runtime

This module is the integration boundary for the canonical OpenMind request flow. It composes existing components through explicit adapters; it does not replace the platform request validator, Meta Orchestrator, HostAgent, or provider adapters.

## Processing order

1. Request preflight: validate the envelope and bind `actor` to a trusted host-authenticated principal.
2. Platform profiler: derive a platform profile from trusted request metadata.
3. Ingress/security proxy: deny before planning when ingress checks fail.
4. Meta Orchestrator: produce a candidate plan.
5. Specialist AI and Agents/Bots: return analysis and proposals only. These outputs are never passed to an execution handler directly.
6. Context Ranker: synthesize candidate outputs and evidence.
7. Governance gate: allow, deny, or request a bounded plan revision.
8. HostAgent: the sole side-effect boundary, called only after an explicit governance allow and a successful metadata audit append.
9. Output egress: normalize/filter the host result before returning it.

The feedback loop is bounded by `maxFeedbackRounds` (0–5). A revise decision requires `metaOrchestrator.revise()`; missing revision support or exhausted rounds produce a safe failure. Fast paths are not implemented as bypasses around request validation, ingress, governance, host mediation, or output egress.

## Adapter contracts

Each dependency is injected so the runtime can be tested without network providers or real side effects.

- `requestValidator.assertAuthenticatedPrincipal(envelope, trustedPrincipal)` returns the trusted principal or throws.
- `handlePlatformRequest(envelope, {principal, signal})` is the entry point used by `PlatformAdapterRegistry`; it delegates to the same authenticated request path.
- Optional `multimodalProcessor.processParts({requestId, scopeId, principal, parts, signal})` processes asset references before planning. It must return `{ok: true, results: [...]}`; missing handlers or authorization fail closed. Text-only requests do not require this adapter.
- `platformProfiler.profile({envelope, principal, signal})`
- `ingressSecurityProxy.inspect({envelope, principal, profile, signal})` returns `{allowed: true}` to continue.
- `metaOrchestrator.plan(request)` returns `{ok: true, plan, digest?}`; optional `revise({request fields, plan, synthesis, decision})` returns a replacement plan.
- `specialistAI.evaluate({request fields, plan, round})` and `agentBotDispatcher.evaluate(...)` return proposals/observations only.
- `contextRanker.synthesize({request fields, plan, specialist, agents, round})`
- `governanceGate.evaluate({request fields, plan, synthesis, round, planDigest})` returns `{decision: "allow" | "deny" | "revise", ...}`.
- `hostAgent.runApprovedPlan(approved, options)` is mandatory. The repository's `HostAgent` now exposes this method and requires a host-injected `verifyApprovedPlan` callback. That callback must bind the exact plan digest, trusted principal, request ID, and governance decision; after verification, HostAgent converts the exact plan to a temporary reviewed playbook and reuses its normal authorization, policy, approval, safety, audit, and DAG execution checks. Without the verifier, execution is denied. The runtime never falls back to `HostAgent.run(goal, options)`, which could independently re-plan and break approval-to-execution binding.
- `outputEgress.process({request, execution, synthesis, plan})`
- Optional `auditLogger.record(metadataEvent)` must be durable enough for the deployment's governance requirements. If the pre-execution approval event cannot be appended, execution is blocked.

## Security invariants

- Client-supplied actor identity is never treated as authentication. A trusted principal must be supplied by the host.
- Specialist and bot outputs are proposals, not commands.
- Governance decisions are explicit and fail closed.
- Only HostAgent may execute approved side effects.
- Raw request bodies, credentials, prompt contents, and model outputs are not copied into audit events.
- This module is an orchestration boundary, not an OS sandbox, network firewall, distributed ledger, authentication server, or production deployment configuration.

## Status

The module, platform ingress adapter contract, multimodal pre-planning hook, and deterministic adapter tests are in the repository. Production readiness still depends on wiring real trusted adapters, configuring provider credentials and policies outside source control, running the repository CI, and deploying the host security boundary. Do not interpret a passing unit test as proof of production isolation.
