# OpenMind Generative AI — Unified System Architecture

**Canonical application entrypoint:** `library/agent_systems/generative_runtime/index.js`  
**Export:** `OpenMindGenerativeRuntime`  
**Architecture status:** unified application composition with explicit implementation limits  
**Branch:** `main`

## 1. Architecture decision

OpenMind is organized as one governed generative-AI application with one canonical request entrypoint and multiple replaceable specialist capabilities.

The public application entrypoint is `OpenMindGenerativeRuntime`. Clients and host adapters should enter through `handle(envelope, options)` (or the compatibility method `handlePlatformRequest`). Direct methods such as `reply`, `plan`, `run`, `runBot` and `collaborateBots` are internal/application APIs for trusted callers and tests; they are not substitutes for host authentication.

The system is not a free-running collection of agents. Registry, Master Council, specialist handlers, bots, knowledge, model providers, memory and tools are composed behind the generative runtime. Each keeps its own contract and trust boundary.

## 2. Unified five-layer architecture

```mermaid
flowchart TB
  CLIENT["Web / CLI / Platform Adapter"]
  subgraph L1["1 · REQUEST & SECURITY"]
    PREFLIGHT["Request preflight"]
    AUTH["Host-authenticated principal binding"]
    MEDIA["Authorized media ingress"]
  end
  subgraph L2["2 · ORCHESTRATION"]
    PROFILE["Host/runtime profile"]
    ROUTER["OpenMindGenerativeRuntime"]
    MASTER["Master Council / intent routing"]
    REGISTRY["AgentRegistry + Component Registry + Catalog"]
  end
  subgraph L3["3 · INTELLIGENCE & COLLABORATION"]
    CONV["GenerativeConversation / GenerativeAI"]
    PROVIDER["ModelProviderRouter / configured model"]
    SPECIALIST["Specialist & Knowledge Network"]
    BOTS["UnifiedBotRuntime / bounded bot collaboration"]
    RANK["Catalog grounding + context synthesis + ResponseNormalizer"]
  end
  subgraph L4["4 · GOVERNANCE & EXECUTION"]
    PLAN["Plan creation and validation"]
    APPROVAL["Trusted plan approval + capability policy"]
    HOST["HostAgent"]
    HANDLERS["Host-injected capability handlers"]
  end
  subgraph L5["5 · OUTPUT & AUDIT"]
    OUTPUT["Normalized answer / plan / execution result"]
    EVENTS["Request lifecycle events"]
    AUDIT["Metadata-only HostAgent audit hooks"]
  end
  CLIENT --> PREFLIGHT --> AUTH --> MEDIA --> PROFILE --> ROUTER
  ROUTER <--> REGISTRY
  ROUTER --> MASTER
  MASTER --> CONV
  CONV <--> PROVIDER
  MASTER --> SPECIALIST
  MASTER --> BOTS
  SPECIALIST --> RANK
  BOTS --> RANK
  CONV --> RANK
  RANK --> PLAN --> APPROVAL --> HOST --> HANDLERS
  RANK --> OUTPUT
  HANDLERS --> OUTPUT
  OUTPUT --> EVENTS
  HOST --> AUDIT
  EVENTS -.-> ROUTER
```

### Layer responsibilities and repository mapping

| Layer | Main responsibility | Current implementation |
|---|---|---|
| 1. Request & Security | Validate envelope, bind trusted identity, process authorized media references | `PlatformRequestValidator`, host platform adapters, `MediaCapabilityRouter` |
| 2. Orchestration | Select task path, retrieve catalog context, route to Master/specialist/bot capabilities | `OpenMindGenerativeRuntime`, `OpenMindMasterCouncil`, `AgentRegistry`, component registry |
| 3. Intelligence & Collaboration | Generate text, retrieve knowledge, run specialist handlers and bounded bot collaboration | `GenerativeConversation`, `GenerativeAI`, `ModelProviderRouter`, `UnifiedBotRuntime`, Vietnamese literature knowledge/specialists |
| 4. Governance & Execution | Validate generated plans, verify approval and authorize each capability before side effects | Master plan verifier, `HostAgent`, `ScopeRouter`, `SafetyInvariantChecker`, `AuditLogger` |
| 5. Output & Audit | Normalize responses, report status and publish privacy-conscious lifecycle metadata | `ResponseNormalizer`, Core EventBus, HostAgent audit hooks |

## 3. Canonical request flow

1. A platform host authenticates the caller and supplies a trusted principal separately from the client envelope.
2. `handle()` delegates to `handlePlatformRequest()`; the request validator checks schema, size, actor and tenant binding.
3. Media references are resolved only by the host-owned media router and authorized modality handlers. Unsupported media and async requests fail explicitly.
4. The runtime preprocesses text, retrieves read-only catalog/knowledge context and resolves the appropriate task path.
5. For ordinary generation, `GenerativeConversation` calls `GenerativeAI` and the configured `ModelProviderRouter`. If no provider is configured or the provider fails, the runtime must report unavailability/failure rather than fabricate a model result.
6. Specialist and bot paths use registered handlers. Bot-to-bot collaboration is bounded by the bot runtime's policy, delegation, concurrency and timeout limits.
7. Planning uses the Master Council and the live AgentRegistry. A `generative.plan` response returns the exact plan, SHA-256 `planDigest`, `planRequestId` and `goalDigest`.
8. A later `generative.execute` request must supply that same plan reference under `context.hints.approvedPlan`; the runtime recomputes and checks the digest and never silently regenerates a different plan. The host approval verifier binds the principal, plan request ID, plan digest and approval reference. HostAgent verifies the same envelope again, then checks handler presence, capability effect policy, authorization, optional scope routing, safety invariants and write approval before invoking a host-injected handler.
9. Results pass through response normalization. Lifecycle events contain bounded metadata rather than prompts, generated content, credentials or raw assets.

### Multi-Master coordination

The Master Council is a conductor-and-domain model, not a single overloaded planner. The primary Master owns global routing, task coordination and final reconciliation. Secondary Masters own bounded domains: Knowledge, Workflow, Quality, Language, Engineering, Models and Multimodal. Each secondary uses a child Core with inherited shared services and domain-local capability filters.

When a goal matches several domains, `planTogether()` requests independent proposals from the matching secondary Masters in parallel (bounded to three by default), then asks the primary Master to reconcile the successful proposals into one global plan draft. This reconciliation does not execute the plan or claim final answer-level conflict resolution. `runIndependent()` routes separately approved tasks to selected Masters with isolated outcomes. Masters exchange typed `master.describe`, `master.plan`, `master.run` and `master.message` messages through the identity-aware bus. Existing single-route `plan()` and `run()` methods remain compatible.

Every file identity is discoverable through \`FileIdentityRegistry\`; only runtime participants registered by trusted code join the message bus. Source-only archives and metadata records are not automatically executed. The bus is in-process and bounded, not a distributed message broker.

## 4. Capability and trust boundaries

- **Model providers generate content; they do not grant authority.**
- **Specialists and bots return evidence, analysis and proposals.** They do not directly perform external writes.
- **Master Council plans are drafts until a trusted verifier approves the exact plan.** The two-phase handoff is `generative.plan` → `context.hints.approvedPlan` → `generative.execute`; execute rejects missing or altered plan references.
- **HostAgent is the only side-effect execution boundary.** The host supplies authorization, approval verification, handlers and any required sandbox.
- **Capability Registry is discovery, not permission.** A registered capability must still be enabled, have a handler and pass policy checks.
- **Media assets use opaque, tenant-scoped references.** Request data cannot supply arbitrary filesystem paths or upstream URLs.
- **Audit events are metadata-only.** The current local AuditLogger hash chain is not a distributed immutable ledger or a cryptographic signature service.

## 5. Cross-cutting services

| Service | Responsibility | Current boundary |
|---|---|---|
| Capability Registry | Discover live agents, components and declared capabilities | Live AgentRegistry/component registry; catalogs remain reference data |
| Shared Context | Carry request-scoped context, evidence and run metadata | In-memory/Core context and local knowledge; not a distributed context fabric |
| Memory & Knowledge | Retrieve scoped knowledge and maintain bounded state | Existing local knowledge and memory components; vector retrieval/distributed memory are not implied |
| Provider Router | Select an explicitly registered model adapter | Provider configuration is host/environment-owned; connectivity must be probed separately |
| Event & Audit | Correlate lifecycle and governed execution | Core EventBus telemetry plus shared transactional PostgresAuditLedger; local AuditLogger remains development-only |
| Multimodal | Process image/audio/document asset references before planning | Built-in tenant/owner-scoped PostgreSQL asset store and authenticated upload API; optional custom adapters for PDF/video |

## 6. Runtime API

- `runtime.handle(envelope, { principal, signal, planApproval })` — canonical application request entrypoint.
- `runtime.generate({ sessionId, message, ... })` — trusted direct text-generation API.
- `runtime.plan(goal, options)` — produce a plan proposal; when multiple domain Masters match, the Council automatically collects bounded parallel proposals and asks the primary Master to reconcile a non-executable draft.
- `runtime.run(goal, options)` — verify and execute an approved single-domain plan through HostAgent. A multi-domain goal returns `MULTI_DOMAIN_TASKS_REQUIRED` unless explicit per-domain tasks are supplied in `options.tasks`; those tasks run with bounded concurrency and isolated outcomes.
- `runtime.runBot(input, options)`, `runtime.collaborateBots(options)`, `runtime.runProject(options)` — bounded bot operations.
- `runtime.runLiterarySpecialist(options)` — invoke the available domain specialist network.
- `runtime.planCollaboratively(goal, options)`, `runtime.runIndependent(tasks, options)`, `runtime.getIdentitySnapshot()` — explicit collaboration and runtime identity diagnostics.
- `core.getService("identityRuntime")` — resolve file/participant IDs and relationships, query host-resolved permissions, check authorization, send typed tasks, and register task handlers. The host injects `resolveIdentityPermissions` and `authorizeIdentityAction`; no resolver or positive decision means no permission is granted.
- `runtime.search(query, options)`, `runtime.getStatus()`, `runtime.getArchitecture()` — read-only discovery and diagnostics.

## 7. Multimodal asset ingress

When OPENMIND_MEDIA_ENABLED=true, the host adapter creates a PostgreSQL-backed MediaCapabilityRouter unless a reviewed custom router is supplied. Authenticated clients upload raw bytes to POST /v1/assets?mediaType=image|audio|document; the service validates MIME allowlists, basic file signatures/UTF-8, byte budgets, trusted principal, tenant and owner scope, and SHA-256 before returning an opaque asset_ref. The normal POST /v1/requests path resolves the reference only for the same owner and tenant. Generated speech assets use the same storage. Runtime database grants are SELECT/INSERT only.

The built-in adapters cover PNG/JPEG/WebP/GIF description, MPEG/WAV/OGG/WebM transcription, speech synthesis, and UTF-8 text/Markdown/CSV/JSON extraction. PDF parsing, video frame extraction, cross-user sharing, retention deletion and external asset CDN delivery are not included by default.

## 8. Implementation status — do not overstate

| Capability | Status | Qualification |
|---|---|---|
| Canonical generative application entrypoint | Implemented | `OpenMindGenerativeRuntime` composes existing services |
| Request envelope validation and trusted-principal binding | Implemented with limits | Host authentication remains external |
| Master Council and live capability routing | Implemented with limits | Uses configured profiles and registered capabilities |
| Provider-backed generation | Implemented with limits | Provider configuration and connectivity are environment-dependent |
| Specialist and bot collaboration | Implemented with limits | Only registered handlers; bounded delegation |
| Knowledge and catalog grounding | Implemented with limits | Existing lexical/local retrieval is not automatically vector RAG |
| Plan approval and HostAgent execution | Implemented with limits | Trusted host verifier, policies, handlers and audit hooks must be injected |
| Multimodal processing | Implemented with limits | Built-in PostgreSQL asset store and authenticated upload route; image/audio/text-document adapters are opt-in; PDF/video remain separate adapters |
| Platform Profiler and Ingress Security Proxy | Implemented with limits | Default request pipeline runs both stages; production requires distributed-audit health before request processing; these are not a network firewall/WAF |
| Network ingress/egress proxy | Not provided by this application runtime | Model inference uses native private stdio; catalog proxy entries and retired model-gateway code are not deployed inference proxies |
| Shared transactional audit ledger | Adapter implemented; deployment configured | PostgreSQL row-lock/transaction adapter plus schema and real PostgreSQL CI test; production DB, backup and permissions are deployment-owned |
| Async distributed job execution | Not implemented | Requires a queue/worker adapter |
| Production deployment baseline | Implemented with limits | Docker, Compose, restricted DB roles, repeatable migrations, authenticated API, Caddy/firewall preflight and readiness are provided; live host deployment, real IdP/provider/approval secrets, WAF and independent penetration test remain external gates |

`library/agent_systems/unified_runtime/` is now composed by `OpenMindGenerativeRuntime` and is the default path for `handle()` / `handlePlatformRequest()`. It supports response-only and planning-only actions without crossing HostAgent, and execute actions only after host plan-approval verification. There is one public authenticated ingress. The old dispatch body remains private during compatibility transition.

## 9. Validation

Run the agent-system tests:

```bash
npm --prefix library/agent_systems test
```

Run the broader repository workflow:

```bash
# GitHub Actions: OpenMind Checks
```

A passing CI job now includes the real PostgreSQL ledger integration test. It still does not prove the security of the external authentication or execution extensions, production TLS/WAF configuration, host network isolation, disaster recovery or penetration-test results. Run the deployment readiness endpoint only after those extensions are installed.


## 9. Native capability execution

The canonical generative runtime exposes a bounded CapabilityRuntime backed by the native capability registry. It can execute dependency layers, bind a completed task's output into a dependent task's input, enforce concurrency and per-task timeout budgets, propagate caller cancellation and preserve partial outcomes.

The default registry exposes eleven bounded capabilities: domain expertise, synthesis, coordination, information management, psychological communication, question answering, reading comprehension, presentation, language-task analysis, evidence calibration and practical-execution planning. Each remains deterministic unless an explicitly registered expert handler or a configured model-backed component is supplied.

The runtime does not turn a plan into authority. Practical execution returns a validated plan only; HostAgent remains the sole boundary for approved external writes, code execution, device actions and other side effects. See [the capability contract](../library/capabilities/README.md).


## 10. Universal System Manifest and complete identity graph

`CATALOG/system-manifest.json` is the canonical declaration of OpenMind's identity namespaces, authoritative source registries, system layers, relationship vocabulary, lifecycle states and authority boundaries. It does not duplicate component, agent, bot, model or source records: those remain in their existing authoritative registries.

`createOpenMindIntelligenceNetwork()` materializes a typed graph from the declared registries and runtime observations. The graph includes registered components, Masters, Cores, Agents, Bots, Skill/Prompt pairs, experts, capabilities, non-generative AI, ML algorithms, model and teacher references, competency curricula, training profiles, platforms, proxy catalogs, future proposals, source repositories, historical modules, submodule gitlinks, and — when the host FileIdentityRegistry is loaded — every parent-repository file stable identity.

Only services and message-bus participants actually observed in the host Core / IdentityMessageBus are marked configured or registered. A static declaration, file identity, manifest, proposal, Skill or Prompt never grants execution authority. Submodule content remains reference-only; only HostAgent may mediate authorized side effects.

The runtime exposes `intelligenceNetwork.getSystemManifest()`, `intelligenceNetwork.declarationSummary()`, and the `systemDeclaration` status field. The graph's file coverage is explicitly marked as live-ledger-backed or declaration-only.
