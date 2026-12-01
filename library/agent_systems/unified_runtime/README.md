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
8. Governance classifies the candidate as `respond`, `plan`, or `execute`. Response and planning actions never call HostAgent; execute requires a host-verified approval bound to the exact plan digest.
9. HostAgent is the sole side-effect boundary, called only after explicit governance allow and a successful metadata audit append. It is required only for execute actions.
10. Output egress validates and normalizes the generated response, plan proposal or host execution result.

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
- `hostAgent.runApprovedPlan(approved, options)` is mandatory for `execute` actions; response and planning-only tasks do not require an execution host. The repository's `HostAgent` now exposes this method and requires a host-injected `verifyApprovedPlan` callback. That callback must bind the exact SHA-256 plan digest, trusted principal, execution request ID, original plan request ID, governance decision and a verified approval reference; after verification, HostAgent converts the exact plan to a temporary reviewed playbook and reuses its normal authorization, policy, approval, safety, audit, and DAG execution checks. Without the verifier, execution is denied. The runtime never falls back to `HostAgent.run(goal, options)`, which could independently re-plan and break approval-to-execution binding.
- `outputEgress.process({request, execution, synthesis, plan})`
- `auditLogger.record(metadataEvent)` is mandatory for execution and must be durable enough for the deployment's governance requirements. If the pre-execution approval event cannot be appended, execution is blocked. `PostgresAuditLedger` is available for shared transactional audit storage and hashes the exact plan digest plus approval reference into the event chain; the deployment must supply a PostgreSQL pool and apply the schema.

## Security invariants

- Client-supplied actor identity is never treated as authentication. A trusted principal must be supplied by the host.
- Specialist and bot outputs are proposals, not commands.
- Governance decisions are explicit and fail closed.
- Only HostAgent may execute approved side effects.
- Raw request bodies, credentials, prompt contents, and model outputs are not copied into audit events.
- This module is an orchestration boundary, not an OS sandbox, network firewall, distributed ledger, authentication server, or production deployment configuration.

## Status

The Unified Runtime is now the default request pipeline composed by `OpenMindGenerativeRuntime`. `PlatformProfiler` and `IngressSecurityProxy` are concrete request-level controls; `PostgresAuditLedger` provides a multi-instance transactional chain adapter; the deployment includes a hardened HTTP boundary, Docker Compose and a least-privilege PostgreSQL role. Image description, audio transcription/synthesis and text-only document adapters are available for explicit opt-in; PDF parsing and video frame extraction remain host-specific. Live production readiness still requires real identity and execution extensions, a reachable provider, a tenant-aware media store, TLS/WAF configuration, external security review and a deployment run.

## Platform profiling and runtime telemetry

`PlatformProfiler` reads host facts from Node's OS/runtime interfaces, not client-supplied device claims. Its versioned profile includes the validated request source/intent, trusted principal type and tenant-scope indicator, input part/byte counts, host OS platform and architecture, Node version, logical CPU count, process uptime, available/total memory, memory-pressure classification and an advisory concurrency hint.

The profiler enforces its own part, text-byte and serialized-request budgets before ingress security and orchestration. Invalid or unavailable host facts return a typed failure; `UnifiedRuntime` stops before ingress, planning, specialist dispatch or generation when profiling explicitly fails. The concurrency hint is advisory only; actual concurrency and rate enforcement remain the responsibility of the API gateway, provider router and host deployment.

No hostname, IP address, environment secret, user-supplied hardware claim or raw prompt content is included in the profile.
