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
