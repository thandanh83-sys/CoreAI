# OpenMind Generative AI Runtime

This directory is the canonical application entrypoint for OpenMind's unified generative AI system.

## Public entrypoint

`OpenMindGenerativeRuntime` composes:

- `PlatformRequestValidator` and host-supplied trusted principal binding
- `OpenMindMasterCouncil` and the live `AgentRegistry`
- `GenerativeConversation`, `GenerativeAI` and `ModelProviderRouter`
- `UnifiedBotRuntime` and bounded bot collaboration
- Vietnamese literature knowledge and specialist handlers
- read-only platform/proxy/model/capability catalogs
- media capability routing when host adapters are installed
- plan approval, HostAgent execution, response normalization and lifecycle events

The runtime is the application composition root. Individual providers, agents, bots, knowledge stores and handlers remain replaceable components with their own contracts.

## Canonical API

```js
const runtime = await createOpenMindGenerativeRuntime(options);

// Preferred request ingress. principal must come from host authentication.
const result = await runtime.handle(envelope, {principal, signal});

// Trusted direct application APIs.
const answer = await runtime.generate({sessionId, message});
const plan = await runtime.plan(goal, options);
const execution = await runtime.run(goal, options);
const botResult = await runtime.runBot(input, {botId, sessionId, signal});

// Read-only diagnostics.
const status = runtime.getStatus();
const architecture = runtime.getArchitecture();
```

`handlePlatformRequest()` remains as a compatibility alias for existing platform adapters. New platform integrations should use `handle()`.

## Security rules

- Never treat `envelope.actor` as proof of authentication. The host supplies the trusted principal separately.
- Catalog records, source archives and bot blueprints are not executable capabilities.
- Generated plans remain drafts until the trusted plan verifier approves the exact plan.
- Side effects run only through HostAgent with host-injected capability handlers, authorization, explicit read/write policy and required approval.
- Missing providers, handlers, policy hooks, approval verifiers or modality adapters must return explicit unavailable/denied results.
- EventBus lifecycle events contain metadata, not prompt text, model output, credentials or raw asset bytes.

## Architecture and status

See [OpenMind Generative AI — Unified System Architecture](../../../docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md) for the canonical five-layer architecture, component mapping, request flow and implementation limits.

`handle()` and `handlePlatformRequest()` now enter the `UnifiedRuntime` pipeline by default. The previous dispatch implementation remains private compatibility/reference code, not a second public ingress. `generative.reply` and `generative.plan` are non-side-effect actions; `generative.execute` requires a host-verified approval reference and the exact plan digest before HostAgent is called.

## Tests

```bash
npm --prefix library/agent_systems test
```

Use `runtime.probeProviders()` to check configured model endpoints and `runtime.checkReadiness({probeProviders:true})` for readiness diagnostics. See [deployment instructions](../../../deploy/README.md). CI tests cover the HTTP boundary, adapter contracts and PostgreSQL ledger transactions; they do not establish the security of your external identity/execution extensions or prove a live production deployment.

## Readiness and canonical ingress

`handle()` is the canonical request entrypoint and delegates to the default `UnifiedRuntime` instance created by the Generative Runtime composition root. The HTTP API calls this same method. `handlePlatformRequest()` is a compatibility alias. The older private request implementation is not the public ingress path.

`checkReadiness({probeProviders:true, requireAudit:true, requireDistributedAudit:true})` verifies the exact configured provider model, shared PostgreSQL ledger health/privileges and execution host. The production host adapter enables `requireDistributedAudit` inside `UnifiedRuntime`, so a missing/unhealthy shared ledger blocks request processing, not only readiness. When media is enabled, the production host adapter creates a tenant/owner-scoped PostgreSQL asset store and media router by default, then registers image description, audio transcription/synthesis and text-document adapters. Authenticated uploads use `POST /v1/assets?mediaType=image|audio|document`; returned opaque references are supplied as `asset_ref` input parts. A custom router must provide its matching upload/store contract and health check. Optional, unconfigured modalities are reported as not configured rather than ready.

`PostgresAuditLedger.healthCheck()` checks that shared tables exist and that the current database role can read/append events, update the per-scope chain head, cannot update/delete audit events, cannot delete chain heads, and is not a privileged database role or schema creator. Request IDs and principal/scope identifiers are hashed before audit persistence.
