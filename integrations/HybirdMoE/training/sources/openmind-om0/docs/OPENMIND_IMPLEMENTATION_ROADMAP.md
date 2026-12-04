# OpenMind Implementation Roadmap — Historical Reference

> **Status: superseded for active runtime decisions (2026-12-03).** The current product is one text-only AI core, one local OM-0 model and deterministic tools. Audio, image, video, task-bot execution, specialist Masters, external inference providers and model fallback are not active roadmap items. Use [Single Intelligence Architecture](SINGLE_INTELLIGENCE_ARCHITECTURE.md) and [OpenMind Repository Map](OPENMIND_REPOSITORY_MAP.md) for the current design. The phases below remain planning history/reference material and must not be read as permission to reintroduce multi-agent or multi-model execution.

## Purpose and status

This document preserves a historical implementation sequence. It distinguishes past proposals from current code and does not define the canonical runtime.

OpenMind currently has a canonical local text inference path through one OpenMindMaster and one native OM-0 provider. The model is not yet a trained general-purpose checkpoint. Production API Gateway, authentication, durable workflow supervision, shared database, mobile clients and approval services remain separate host/deployment work and are not evidence of additional AI models.

Read this roadmap together with:
- [Single Intelligence Architecture](SINGLE_INTELLIGENCE_ARCHITECTURE.md) — normative single-core, single-model and text-only product scope.
- [Unified Runtime Architecture HLD](OPENMIND_UNIFIED_RUNTIME_HLD.md) and [Runtime Architecture](OPENMIND_RUNTIME_ARCHITECTURE.md) — historical proposals only; do not use their multi-agent diagrams as active designs.
- [OpenMind Learning Path](OPENMIND_LEARNING_PATH.md) — recommended reading order and map of extension catalogs.
- [Unified Multi-platform AI Architecture](UNIFIED_AI_PLATFORM_ARCHITECTURE.md)
- [Platform Agent Roadmap](PLATFORM_AGENT_ROADMAP.md)
- [Request envelope schema](../schemas/platform-request-envelope.schema.json)
- [Configuration pack](../configs/README.md)
- [OpenAI source review](OPENAI_SOURCE_REVIEW.md)

## Architecture principles

1. **One intelligence core.** All generative reasoning uses the one local OM-0 model and shared context.
2. **Thin clients.** Web, CLI and future clients submit the same authenticated text request contract; clients do not contain model credentials or alternate inference paths.
3. **Deterministic tools.** Registries and capability handlers provide data or bounded operations, not separate AI personas or model calls.
4. **Default deny for side effects.** External writes, code execution and dependency installation require explicit host policy, authorization and approval.
5. **Local inference only.** The active model route is locked to the single native OM-0 provider; no external provider, model ensemble or fallback is permitted.
6. **Incremental deployment.** Validate the local text runtime and model quality before expanding application services.

## Current capability baseline

| Capability | Existing foundation | Still required |
|---|---|---|
| Request validation | `PlatformRequestValidator`, JSON Schema | Gateway, trusted identity source, quota and idempotency service |
| Routing | Intent classifier, registry, `AgentPipelineOrchestrator` | End-to-end ingress/session/context service |
| Planning | `TaskPlaybookPlanner` selects reviewed playbooks | Additional curated playbooks; no free-form model planner today |
| Workflow execution | `WorkflowGraphEngine` supports supplied DAG execution | Durable jobs, leases, distributed recovery and operational supervisor |
| Model inference | One local OM-0 provider via native stdio; router is locked to that provider | Train and evaluate OM-0; verify checkpoint integrity, local resource use and offline behavior |
| Retrieval | Local lexical search, KnowledgeGraph, UnifiedMemory exact-field fact ledger | Ingestion lifecycle, source trust, embeddings/vector search and retrieval evaluation |
| Persistence | JSON content/cache, `VersionedStateStore`, ExperienceArchive and UnifiedMemory local provenance ledger | Shared transactional store, object storage, cross-device sessions and distributed memory |
| Governance | ScopeRouter, SafetyInvariantChecker, AuditLogger, signed goal-contract schema, HostAgent authorization preflight | Trusted signature verifier, approval service, DLP/redaction lifecycle, external oversight and remote immutable audit |
| Operations | Diagnostic runner, six benchmark contracts and EvolutionEngine baseline/candidate evaluator | Sandboxed runner, production telemetry, metrics/tracing, alerting, SLOs and deployment automation |

## Strategic delivery sequence P0–P7

The canonical five-layer design and stage numbering are defined in [Unified Runtime Architecture HLD](OPENMIND_UNIFIED_RUNTIME_HLD.md). The strategic phases below express its delivery order. The detailed Phase 0–6 work packages that follow are retained as implementation detail; the mapping is intentionally not one-to-one.

| Strategic phase | Focus | Existing detailed work packages | Exit evidence |
|---|---|---|---|
| **P0 — Foundation** | Six contract families, schema versioning, identity/trust boundary, capability manifest and compatibility tests | Phase 0 | Contract fixtures and consumer/producer tests pass; principal binding is host-controlled |
| **P1 — Core Runtime** | Local vertical slice: request → route → candidate → synthesis → validated output; minimum default-deny, timeout and audit controls | Phases 1–2 | One request is traceable end-to-end; no side effect can bypass HostAgent |
| **P2 — Trust & Governance** | Policy, RBAC/AuthZ, approval binding, HostAgent mediation, redaction and adversarial tests | Phase 5 plus required P1 safeguards | Negative tests prove unauthorized/unapproved actions never invoke handlers |
| **P3 — Knowledge & Memory** | Ingestion, retrieval, source provenance, memory scope/lifecycle, retention and deletion | Phase 3 | Evidence resolves to versioned sources; scope and lifecycle tests pass |
| **P4 — Native OM-0 & Clients** | One local OM-0 provider, locked routing, and thin Web/CLI clients | Phase 4 (re-scoped) | Success, unavailable, timeout, cancellation and malformed-response paths are tested; no external provider or fallback |
| **P5 — Operations & Durability** | Metrics, traces, health, backup/recovery, persistence and load testing | Phase 6 | Recovery and operational procedures are repeatable and documented |
| **P6 — Multi-platform Clients** | Future mobile/client adapters and tenant isolation while preserving one shared AI core | Deferred until the local text runtime is stable | All clients use the same single OM-0 core; no multi-agent or multi-model collaboration |
| **P7 — Controlled Evolution** | Benchmarks, evaluator, SkillForge review lifecycle and capability promotion | Phase 6 follow-up | No capability is activated without evidence, regression/security tests and explicit approval |

**Safety sequencing:** P1 must already include minimum default-deny, trusted principal binding, permission checks, bounded timeout/cancellation and mandatory audit hooks. P2 strengthens and proves Governance; it is not permission to postpone safety until after side-effect code exists.

## Phase 0 — Freeze the contracts

**Goal:** agree on the data and policy boundary before creating network services.

Deliverables:
- Versioned request/response envelopes and stable error codes.
- Authenticated principal contract; client-provided `actor` is untrusted until bound to a host-verified identity.
- Task lifecycle, idempotency, cancellation and event contracts.
- Capability and tool manifests with read/write classification.
- Asset reference contract for large uploads; avoid embedding large binary payloads in task envelopes.
- Tenant, retention, provenance and audit metadata rules.

Reuse `schemas/platform-request-envelope.schema.json` and `PlatformRequestValidator`. Add compatibility tests and explicit migration policy before changing required fields.

**Exit criteria:** schemas validate representative success/failure cases; unknown fields and oversized inputs are rejected; the validator receives a trusted principal from the host and never authenticates a user on its own.

## Phase 1 — Local API Gateway and identity

**Goal:** create one controlled ingress for Web/CLI first; add mobile clients later.

Implementation decisions:
- Keep the service in the Node.js ecosystem unless an architecture decision record justifies a separate Python or Go service.
- Evaluate a lightweight Node HTTP framework (for example Fastify) against the existing ESM library; record the choice in an ADR before adding dependencies.
- Start with `POST /v1/execute` and `GET /v1/tasks/{taskId}`. Add asset-upload and event endpoints only when their contracts are ready.

Required controls:
- Verify identity at the server boundary using the chosen trusted authentication provider.
- Bind the validated envelope actor to the authenticated principal; never trust a client-supplied actor ID.
- Enforce request size, deadlines, rate limits, tenant quotas and idempotency.
- Authorize asset references and prevent cross-tenant reads.
- Return stable error envelopes and correlation IDs.
- Keep provider/API credentials on the server; do not ship them to browser or mobile clients.

**Exit criteria:** integration tests cover unauthenticated requests, wrong tenant, invalid envelopes, rate limits, duplicate idempotency keys, deadline expiry and safe error handling.

## Phase 2 — Orchestration and task lifecycle

**Goal:** compose existing components into one explicit request path.

Suggested flow:
1. Gateway authenticates and validates the request.
2. Intent classifier and agent registry identify eligible capabilities.
3. `TaskPlaybookPlanner` chooses a reviewed playbook and validates its DAG.
4. `HostAgent` performs local supervision: each planned capability must have a host-injected handler and explicit `read`/`write` policy; it authorizes every step before execution, and all `write` or playbook-marked approval steps require trusted verification.
5. `WorkflowGraphEngine` executes the supplied plan with bounded concurrency, timeout and cancellation.
6. `AgentPipelineOrchestrator` invokes registered specialist agents where the plan requires them.
7. Evidence and output validators check the result before it is returned or stored.

Important boundaries:
- `TaskPlaybookPlanner` selects and validates a plan; it does not execute nodes.
- `WorkflowGraphEngine` executes a supplied graph; it does not invent a plan.
- `HostAgent` composes the approved planner and local DAG engine with explicit read/write capability policies, authorization and approval callbacks; missing policies fail closed, write capabilities require approval, and it does not authenticate users, create free-form plans or launch remote agents. Optional ScopeRouter and SafetyInvariantChecker hooks preflight scope/action metadata; optional AuditLogger records decisions before execution and a failed pre-execution audit append blocks the run; ExperienceArchive records scoped execution metadata only.
- `AgentPipelineOrchestrator` routes registered agents; it is not a durable cross-process supervisor.
- Retry only operations whose idempotency and replay behavior are explicit. Do not silently replay external writes or provider calls.
- Approval-required nodes must stop at a checkpoint until a trusted approval service exists.

**Exit criteria:** one fixed end-to-end playbook runs locally with structured node status, cancellation, bounded concurrency, timeout behavior and tests proving that approval-required actions do not execute automatically.

### Phase 2 follow-up — Experience Archive

The first local Experience Archive implementation lives at `library/memory_systems/experience_archive/`.

- It composes `VersionedStateStore`; it does not add a database or external service.
- It stores run/task/scope identifiers, normalized intent and status, optional playbook identity, bounded step status/attempt/duration metadata, optional structured evaluation labels/score and opaque artifact IDs.
- It requires `scopeId` for every read and deletion operation. The host must bind that scope to an authenticated principal; this module does not authenticate or authorize tenants.
- Raw prompts, inputs, model outputs and free-form error strings are rejected by the record contract.
- Retention is bounded by a configurable total record limit. Scoped delete and clear operations support privacy deletion requests.
- It does not yet perform semantic retrieval, experience replay, automatic skill extraction or long-term memory consolidation.

**Skill Forge foundation:** `library/evolution/skill_forge/` now mines repeated ordered capability sequences from completed runs with passing evaluator evidence. It requires at least three successful runs across three distinct tasks by default, preserves source run IDs and evaluator/rubric provenance, and emits non-executable proposals only. It does not generate code, infer missing DAG dependencies, create manifests or write to the active registry.

**Next step:** add an explicit review/approval lifecycle and schema-checked skill packaging. Keep publication disabled until review, contract tests and regression evaluation are complete.

## Phase 3 — Persistence and shared data

**Goal:** separate logical data contracts from physical storage choices.

Local MVP:
- Keep `VersionedStateStore` for local development and bounded state.
- Keep `CachedJsonDataHub` and `JSONContentRegistry` for deterministic local fixtures and curated content.
- Keep retrieval indexes rebuildable from source-of-truth documents.

Production options to evaluate:
- Relational database (for example PostgreSQL) for users, tenants, permissions, task metadata, provenance and transactions.
- Object storage for uploaded documents and media, with scoped IDs and retention.
- Redis or a durable queue only if rate limiting, leases, distributed claims or event fan-out require it.
- pgvector or a dedicated vector database only after an embedding model, ingestion pipeline, deletion semantics and retrieval evaluation exist.

Required controls:
- Schema migrations, transaction boundaries, backup/restore tests and disaster-recovery targets.
- Tenant isolation and access checks at every query boundary.
- Encryption in transit and host-managed encryption at rest.
- Retention/deletion policies for sessions, uploaded assets and task metadata.
- Do not persist raw prompts, full conversations or model outputs by default.

**Exit criteria:** storage adapters pass contract tests; migrations and restore are tested; retention and tenant-isolation tests pass. Do not claim distributed storage until it is actually deployed and exercised.

### Phase 3 follow-up — Unified Memory local foundation

`library/memory_systems/unified_memory/` now provides an append-only, scope-filtered fact ledger with source IDs, confidence and timestamps. Retraction and supersession are additional events, not destructive overwrites. It can project active facts into the existing `KnowledgeGraph`.

This is not vector memory, semantic search, distributed synchronization, automatic memory consolidation, sheaf consistency, MARL or continual model training. Source trust, privacy classification, principal authentication and scope binding remain caller/host responsibilities.

## Phase 4 — Provider and client adapters

**Model provider adapters**
- Implement one optional adapter behind `ModelProviderRouter`; do not put provider-specific code in generic reasoning components.
- Define transport, supported operations, model identifiers, timeout/cancellation, error mapping, usage metadata and version pinning.
- Resolve credentials through a host secret manager. A config entry containing an environment-variable name is not itself a secret loader.
- Make retry/fallback policy explicit and idempotency-aware; the current router intentionally does not retry or fail over.

**Client adapters**
- Start with Web or CLI and keep both thin.
- iOS/Android should use the same gateway contracts and upload references rather than embedding model keys or orchestration.
- Long-running tasks should return a task ID and use polling or authenticated event delivery.

**Exit criteria:** adapter contract tests cover success, provider errors, timeout, cancellation, malformed response, credential absence and usage metadata. Client tests verify that credentials are never embedded in shipped bundles.

### Phase 4 follow-up — External agent protocol boundary

`library/adapters/external_agent_adapter/` validates a scoped, read-only request and delegates to host-injected transport and authorization functions. There is no bundled HTTP client, endpoint discovery, credential loader, remote write action or unrestricted egress. The host transport must enforce destination allowlists, TLS, deadlines and response validation.

## Phase 5 — Governance and guardrails

**Goal:** enforce policy at trust boundaries, not only in prompts.

Implement in this order:
1. Default-deny tool registry and capability authorization.
2. Separate read tools from write/action tools.
3. Validate structured outputs and source/evidence references.
4. Treat retrieved documents, browser results and tool output as untrusted data.
5. Add PII/secret redaction before logs and external calls.
6. Introduce an approval workflow for external writes, installs, account changes and other privileged actions.
7. Add content policy classifiers only after provider, privacy, latency and failure-mode review.

Do not treat regex, a prompt instruction or a static INI flag as a complete security boundary. Shell/code execution, remote code loading, unrestricted egress and anti-bot/access-control bypass are not part of the initial MVP.

**Exit criteria:** tests prove denied tools cannot run, untrusted input cannot change policy, tenant boundaries hold, sensitive payloads are redacted, and write actions require an auditable approval decision.

### Phase 5 follow-up — Local governance foundations

Implemented `ScopeRouter` (default-deny scope/capability rules), `SafetyInvariantChecker` (action metadata preflight) and `AuditLogger` (append-only local hash-chain metadata). Added `schemas/goal-contract.schema.json` and structural schema validation.

These modules do not authenticate users, verify Ed25519 signatures, issue approvals, provide a process sandbox/firewall, redact arbitrary PII or create tamper-proof remote audit storage. Do not treat their presence as a complete production Governance Plane.

## Phase 6 — Observability, evaluation and release

**Goal:** make the system diagnosable before increasing autonomy or scale.

- Structured logs should contain request/task IDs, component IDs, timings and status—not raw prompts, credentials or personal payloads by default.
- Add metrics for request rate, errors, latency, queue depth, provider usage and budget.
- Add traces across gateway, orchestration, retrieval, provider adapter and storage boundaries.
- Build evaluation sets for routing, retrieval relevance, evidence coverage, tool policy and output schema validity.
- Test retries, cancellation, concurrency, degraded providers, storage recovery and rate-limit behavior.
- Define deployment rollbacks, configuration versioning, alert thresholds and service ownership.

**Exit criteria:** each service has health checks, dashboards/alerts, repeatable evaluations, rollback instructions and CI coverage. A passing unit test is not a production-readiness assessment.

### Phase 6 follow-up — Benchmark and evolution evaluator

`tools/benchmarks/foundation-regression-suite.json` records six deterministic benchmark contracts. `scripts/validate-benchmarks.py` validates the registry. `EvolutionEngine` compares baseline/candidate reports returned by a host-injected runner and flags regressions.

The runner must itself be sandboxed by the host. EvolutionEngine cannot generate source code, write files, create Git commits, open or merge pull requests, or bypass human review. A non-regressing report is only eligible for review, not deployment approval.

## Reuse map for the six OpenAI references

| Reference | OpenMind use | Boundary |
|---|---|---|
| OpenAI Symphony | Work-item eligibility, isolated-workspace and orchestration design | Keep the upstream Elixir service source-only; do not treat its tracker/workspace integrations as an active OpenMind service |
| OpenAI Agents SDK (Python) | Agent contracts, handoffs, guardrails, sessions and tracing patterns | Do not import the Python SDK into the Node.js/ESM runtime |
| OpenAI Python SDK | Optional future API adapter contract and transport behavior | Keep SDK-specific transport and credentials outside provider-neutral OpenMind components |
| OpenAI Cookbook | Evaluation, security review, tracing and workflow examples | Examples are selective references with per-example dependencies, not one installable runtime package |
| gpt-oss | Historical open-weight model research reference only | Not an active inference backend; canonical runtime uses local OM-0 only |
| OpenAI.fm | TTS request flow, voice catalog and browser UX reference | The demo is not a OpenMind speech runtime or provider adapter |

Pinned upstream commits, tree indexes and license notices are maintained in `docs/OPENAI_SOURCE_REVIEW.md`, `docs/IMPORT_STATUS.md`, `sources/research-source-indexes/` and `docs/THIRD_PARTY_NOTICES.md`.

## Recommended first milestone

Build only this thin vertical slice:

`Web/CLI → authenticated local gateway → PlatformRequestValidator → one reviewed playbook → WorkflowGraphEngine → local retrieval/validator → response`.

Do not start by deploying all 21 roadmap roles, a vector database, multi-provider failover or unrestricted agent tools. Once the vertical slice has integration tests and a documented trust boundary, extend it one adapter or service at a time.
