# OPENMIND — Unified Runtime Architecture HLD

> **Status:** Superseded historical HLD — reference only  
> **Branch baseline:** `main` · **Reviewed:** 2026-12-01  
> **Normative design:** [Single Intelligence Architecture](SINGLE_INTELLIGENCE_ARCHITECTURE.md). The five-layer collaboration diagrams and workflow below record an earlier target proposal; do not implement or activate their specialist-agent, multi-Master or media-routing paths under the current scope. A diagram node is not evidence of an active service.
> **Scope update (2026-12-03):** Audio, image and video capabilities are FROZEN and must not be enabled or implemented in the current scope.

## 1. Architecture decision

This historical proposal described a governed runtime with multiple collaboration roles. That design is superseded: the current application runtime uses one OpenMindMaster, one OM-0 model and deterministic tools.

1. **Request & Security** — receive, validate, authenticate at the host boundary, bind a trusted principal, sanitize and classify input.
2. **Orchestration** — inspect available runtime capabilities, select a bounded execution path, dispatch work and enforce hop/deadline/cancellation budgets.
3. **Intelligence & Collaboration** — specialist handlers, agents, bots, retrieval and model adapters analyze and return structured candidates. They do not receive implicit authority to perform external writes.
4. **Governance & Execution** — verify the plan, scope, policy, capability permissions and approval; mediate every side effect through HostAgent and host-injected handlers.
5. **Output & Audit** — validate the result, persist required audit metadata, then return a normalized response and explicit execution status.

Two cross-cutting facilities support these layers:

- **Capability Registry / Catalog:** discovery and versioned manifests for capabilities. Registry presence does not prove that a handler is active, healthy, authorized or executable.
- **Shared Context & Audit Ledger:** scoped references and append-only event history. It is not a default sink for raw prompts, secrets, full model output or arbitrary payloads.

### Non-negotiable execution boundary

`Candidate`, `CapabilityPlan` and `ExecutionPlan` are data, not permission. 4a. SPECIALIST AI, Agents and Bots may analyze, retrieve permitted read-only evidence, propose a plan and prepare arguments. Any operation classified as `write`, external mutation, device action, code execution or other side effect must pass Governance and be executed only by HostAgent using a trusted, host-injected handler. Missing principal, policy, handler, authorization, required approval or mandatory audit means deny / safe failure.

## 2. Canonical request lifecycle

```mermaid
flowchart TB
  U["USER / CLIENT REQUEST"]
  subgraph RQ["LAYER 1 · REQUEST & SECURITY"]
    EDGE["Ingress Boundary\nTLS · host authentication · rate limit"]
    PRE["0. REQUEST PREFLIGHT\nsize · envelope schema · content-type"]
    SEC["2. INGRESS / SECURITY PROXY\nprincipal binding · sanitization · trust labels"]
  end
  subgraph OR["LAYER 2 · ORCHESTRATION"]
    PROF["1. PLATFORM PROFILER\nhost facts · resource budget · available adapters"]
    META["3. META ORCHESTRATOR\nregistry discovery · route · schedule · budgets"]
    PATH{"Execution path"}
  end
  subgraph INT["LAYER 3 · INTELLIGENCE & COLLABORATION"]
    SPEC["4a. SPECIALIST AI\nretrieval · classification · reasoning · verification"]
    AGENT["4b. AGENTS & BOTS\nanalysis · capability planning · draft arguments"]
    CROSS["Cross-check / Reconciliation\nstructured evidence · conflict status"]
  end
  SYN["5. CONTEXT RANKER & GOAL SYNTHESIZER\nrank · deduplicate · reconcile · response or Candidate DAG"]
  subgraph GOV["LAYER 4 · GOVERNANCE & EXECUTION"]
    GATE["6. GOVERNANCE & EXECUTION GATE\nplan validation · scope · RBAC/AuthZ · policy · approval"]
    DEC{"Decision"}
    HOST["HostAgent\napproved capability mediation"]
    HANDLER["Host-injected handler / approved workflow"]
  end
  subgraph OUT["LAYER 5 · OUTPUT & AUDIT"]
    VALID["Output Validation\nschema · evidence · safety · normalization"]
    COMMIT["Final Audit Commit\nrequired metadata event"]
    EGRESS["7. OUTPUT EGRESS\nanswer · status · evidence refs · provenance"]
    FAIL["SAFE FAILURE / ESCALATION\nerror code · reason · recovery state"]
  end
  REG["CAPABILITY REGISTRY / CATALOG\nmanifest · version · state · permission metadata"]
  LEDGER[("SHARED CONTEXT & AUDIT LEDGER\ntrace · event refs · candidate refs · provenance · timings")]

  U --> EDGE --> PRE --> SEC --> PROF --> META
  SEC -->|"sanitized / scoped context refs"| LEDGER
  META <--> REG
  META --> PATH
  PATH -->|"simple / eligible fast path"| SYN
  PATH -->|"specialist analysis"| SPEC
  PATH -->|"agent planning"| AGENT
  SPEC <-->|"orchestrated evidence exchange"| AGENT
  SPEC --> CROSS
  AGENT --> CROSS
  CROSS -->|"reconciled or unresolved with confidence/status"| SYN
  CROSS -.->|"bounded conflict signal"| META
  META -.->|"bounded re-dispatch"| SPEC
  META -.->|"bounded re-dispatch"| AGENT
  SYN --> GATE --> DEC
  DEC -->|"response-only allowed"| VALID
  DEC -->|"side effect approved"| HOST --> HANDLER --> VALID
  DEC -->|"revise · retry budget remains"| SYN
  DEC -->|"denied / retry exhausted"| FAIL
  VALID --> COMMIT --> EGRESS
  FAIL --> COMMIT

  PROF -.->|"runtime telemetry"| LEDGER
  META -.->|"routing / hop events"| LEDGER
  SPEC -.->|"candidate / evidence refs"| LEDGER
  AGENT -.->|"candidate / plan refs"| LEDGER
  CROSS -.->|"conflict / reconciliation events"| LEDGER
  SYN -.->|"synthesis / DAG refs"| LEDGER
  GATE -.->|"policy / approval decision"| LEDGER
  HOST -.->|"execution metadata"| LEDGER
  VALID -.->|"validation result"| LEDGER
  COMMIT -.->|"commit status"| LEDGER
```

### Stage numbering inside the five layers

The five responsibility layers are the architectural grouping; the numbered stages are the processing nodes inside those layers.

| Stage | Canonical node | Responsibility |
|---|---|---|
| 0 | Request Preflight | Bounded schema, size and format checks; no raw unauthenticated payload is written to audit |
| 1 | Platform Profiler | Trusted host/runtime facts and resource budget |
| 2 | Ingress / Security Proxy | Sanitization, trust labels and host-bound principal context |
| 3 | Meta Orchestrator | Capability discovery, routing, scheduling and bounded re-dispatch |
| 4a | Specialist AI | Retrieval, ranking, classification, reasoning and verification |
| 4b | Agents & Bots | Task analysis and capability planning; no implicit side-effect authority |
| 5 | Context Ranker & Goal Synthesizer | Reconcile candidates and produce response or declarative plan proposal |
| 6 | Governance & Execution Gate | Policy, authorization, approval and HostAgent-controlled execution |
| 7 | Output Egress | Return validated answer, evidence references, execution status and provenance after required audit commit |

### Arrow semantics

- **Solid arrows:** request, context, candidate, plan or result propagation.
- **Dotted arrows:** telemetry, provenance, feedback and bounded re-dispatch.
- **Collaboration:** logical exchange of structured evidence through the orchestrator/runtime contract; not unrestricted agent-to-agent authority.
- **Fast path:** 3. META ORCHESTRATOR → Synthesis. It skips unnecessary specialist fan-out only; it does not skip input security, Governance, output validation or required audit.
- **No usable provider:** attempt only an explicitly configured, policy-compatible fallback. If none is available, return a typed safe failure; never fabricate a successful result.

## 3. Control-flow rules

### 3.1 Signal conflict — bounded feedback loop #1

`Specialist / Agent → 3. META ORCHESTRATOR → bounded re-dispatch → Specialist / Agent → Synthesis`

A conflict can mean contradictory evidence, missing evidence, incompatible candidate schemas or an unavailable capability. The orchestrator classifies the conflict and may dispatch a targeted cross-check. It may instead forward an unresolved candidate with explicit uncertainty. Conflict does not automatically imply retry.

Required controls: `max_hops`, `timeout_ms`, cancellation propagation, concurrency limit, duplicate-dispatch protection and idempotency-aware retry.

### 3.2 Governance rejection — bounded feedback loop #2

`Governance → Synthesis → Governance`

Governance returns a structured decision, reason code and policy reference. It does not rewrite the plan. Synthesis may produce a revised plan, which must be revalidated from the beginning of the governance decision. Once `max_retries` is exhausted, stop and return safe failure / escalation. A denied action must never be run as a fallback.

### 3.3 Approval decision types

| Decision | Permitted next step |
|---|---|
| `allow_response` | Output validation; no side-effect handler is invoked |
| `approve_execution` | HostAgent re-checks principal, policy, handler and approval before execution |
| `revise` | Return reason and policy reference to Synthesis within retry budget |
| `deny` | Safe failure; no execution |
| `indeterminate` | Fail closed for side effects; return a controlled unavailable/error state |

A read-only operation is not automatically harmless: it still requires authorization, scope checks and data-access policy.

## 4. Security, audit and shared context

### 4.1 Request trust boundary

1. TLS, authentication, rate limiting and transport-level limits belong at the host ingress boundary.
2. Minimal preflight may reject oversized or malformed envelopes before expensive processing.
3. Bind the request actor to a host-verified principal. A client-provided actor field is not authentication.
4. Sanitize and label untrusted content before it enters prompts, retrieval, tools or shared context.
5. Never write an untrusted raw request body or secret-bearing payload to the audit ledger.

### 4.2 Ledger contract

The logical ledger records event metadata and references, not every payload.

| Domain | Suggested fields |
|---|---|
| Correlation | `request_id`, `task_id`, `run_id`, `trace_id`, `correlation_id` |
| Context | scoped `goal_ref`, constraint refs, preference refs |
| Candidate | `candidate_id`, source component/version, evidence refs, status |
| Execution | `hop_count`, `retry_count`, `timeout_ms`, cancellation state |
| Provenance | `model_id`, `agent_id`, `capability_id`, source refs |
| Governance | decision, policy ID/version, approval status, reason code |
| Performance | `latency_ms`, bounded resource/usage metadata |
| Result | output reference, validation status, final status |

Rules:
- Append-only event semantics; corrections use new events rather than silent mutation.
- Every event is scoped and traceable.
- Store opaque references or hashes where payload retention is unnecessary.
- Enforce access control, retention, deletion and privacy classification. Append-only does not mean data can never be deleted under an approved retention/deletion process.
- Commit required final audit metadata before output egress. If mandatory audit is unavailable, do not claim a fully completed audited operation; apply the configured fail-closed policy.

**Current implementation note:** `AuditLogger` remains a local metadata journal with a SHA-256 hash chain backed by `VersionedStateStore`. `PostgresAuditLedger` now provides a shared transactional per-scope hash chain using PostgreSQL row locks and append-only event rows; the repository includes a real PostgreSQL concurrency/tamper-detection CI test. It is not a digital signature service and does not prevent a database superuser from rewriting all history. Production use requires the supplied least-privilege role, off-host backups and operational monitoring. `ExperienceArchive` and `UnifiedMemory` remain separate scoped local stores, not one shared distributed context service.

## 5. Capability Registry and Core Ecosystem

Capability Registry is a discovery/control-plane concept, not a sequential runtime stage. It exposes versioned manifests and state such as `active`, `disabled`, `blueprint` or `unavailable`. The runtime must still verify handler availability, compatibility, policy and authorization at use time.

Capability domains:
- Knowledge & Retrieval
- Memory & State
- Reasoning & Decision
- Agents & Workflow
- Models & Adapters
- Validation & Output
- Governance
- Evaluation & Evolution

Evolution may create a proposal or candidate package only. Activation requires review, security checks, contract tests, regression evaluation and explicit approval.

## 6. Foundational contracts

The following six contracts are the target contract families. Existing schemas are reused where they already cover the required boundary; this HLD does not claim all six are implemented as canonical schemas yet.

| Contract | Purpose | Existing baseline / gap |
|---|---|---|
| Request | normalized request, trusted principal binding, task and context refs | `schemas/platform-request-envelope.schema.json` exists; host identity binding remains external |
| Candidate | structured intermediate evidence / answer / plan with status and provenance | proposed; needs canonical schema and contract tests |
| Event | append-only event envelope, scope and trace metadata | `AuditLogger` has a narrower local event shape; general runtime event schema is not yet established |
| Error | stable code, category, retryability, safe message and correlation | error handling exists across modules; unified error schema/catalog needs consolidation |
| ExecutionPlan | DAG nodes, dependencies, capability refs, budgets and approval requirements | `TaskPlaybookPlanner` and `WorkflowGraphEngine` support parts; common versioned plan schema remains to be locked |
| Capability | manifest, version, effect class, permissions, handler state and compatibility | component/agent manifests and catalog exist; one unified capability contract remains to be locked |

Candidate example (illustrative only; not a repository schema):

```json
{
  "schemaVersion": "1.0",
  "candidateId": "candidate-001",
  "traceId": "trace-001",
  "kind": "analysis",
  "status": "proposed",
  "source": {
    "componentId": "specialist-ai",
    "componentVersion": "1.0"
  },
  "contentRef": "context://candidate-001",
  "evidenceRefs": [],
  "confidence": null,
  "createdAt": "2026-12-01T00:00:00Z"
}
```

A Candidate is never an authorization token and cannot self-promote into an approved ExecutionPlan.

## 7. Repository implementation mapping — verified baseline

The following mapping reflects code/docs inspected on `main`; it is not a claim that the full target architecture is implemented.

| Architecture responsibility | Repository baseline | Verified boundary / remaining work |
|---|---|---|
| Request validation | `library/validation_and_safety/platform_request_validator/`, `schemas/platform-request-envelope.schema.json` | Validates envelope and binds actor to a principal supplied by host; it does not authenticate users |
| Meta orchestration | `library/agent_systems/generative_runtime/`, `agent_pipeline_orchestrator/` | Existing local routing/pipeline primitives; not a durable distributed supervisor |
| Bot runtime | `library/agent_systems/unified_bot_runtime/` | Bounded local delegation, concurrency, retry and timeout controls; bot profile does not grant write authority |
| Planning | `task_playbook_planner/`, Master plan creator | Selects/reviews playbooks and produces plans; not permission to execute |
| Controlled execution | `host_agent/`, `workflow_graph_engine/` | Host-injected handlers and read/write policies; authorization required; write/approval steps require trusted verifier |
| Governance primitives | `scope_router/`, `safety_invariant_checker/`, `audit_logger/` | Optional HostAgent hooks; checker is not a sandbox/firewall; audit is local metadata journal |
| Model adapter selection | `library/data_and_model_adapters/model_provider_router/` | Router selects injected adapters; provider transport/credentials/fallback must be explicitly configured |
| Knowledge / retrieval | `knowledge_systems/local_text_search/`, `knowledge_graph/`, `local_knowledge_agent/` | Lexical/graph/local retrieval; do not label as semantic vector RAG without embedding pipeline |
| Memory / state | `unified_memory/`, `versioned_state_store/`, `experience_archive/` | Scoped local persistence; not a distributed shared context service |
| Registry / catalog | `CATALOG/index.json`, component registry, agent/bot manifests | Discovery metadata; runtime must verify enabled state and actual handler |
| Evolution | `library/evolution/evolution_engine/`, `skill_forge/` | Evaluation/proposal foundation; no autonomous publication or activation |

## 8. Delivery roadmap P0–P7

| Phase | Focus | Exit criteria |
|---|---|---|
| P0 — Foundation | lock six contract families, schema versioning, identity boundary, capability manifest and compatibility tests | contracts validate success/failure fixtures; unknown/unsafe fields are rejected |
| P1 — Core Runtime | one local vertical slice from request to output; bounded dispatch, default-deny, timeout, cancellation and audit hooks | one request is traceable end-to-end; no side effect occurs without HostAgent gate |
| P2 — Trust & Governance | policy, scope, RBAC/AuthZ, trusted approval verifier, HostAgent mediation and adversarial tests | unauthorized, unapproved or unaudited required actions are denied |
| P3 — Knowledge & Memory | ingestion, retrieval, provenance, memory lifecycle and quality evaluation | evidence can be traced to scoped sources; retention/deletion tests pass |
| P4 — Provider & Client | concrete provider transport, explicit fallback, Web/CLI adapters and host-managed credentials | success, unavailable, timeout, cancellation and malformed provider responses are tested |
| P5 — Operations & Durability | monitoring, tracing, persistence, backup, restore, recovery and load tests | operational failure/recovery behavior is measured and documented |
| P6 — Multi-platform Clients (deferred) | thin mobile/web clients using the same single OpenMindMaster | clients share contracts and one model context; independent agents or models are not activated |
| P7 — Controlled Evolution | benchmark, evaluator, SkillForge proposal/review and capability release process | no capability is activated without review, tests and explicit approval |

P1 includes the minimum safety baseline; P2 strengthens and independently verifies it. Do not postpone default-deny, trusted principal binding, timeout, cancellation or audit requirements until after side-effect code exists.

## 9. Invariants

1. An Agent cannot grant itself permissions or invoke side effects outside HostAgent.
2. Blueprint, catalog record or Candidate does not imply active runtime capability.
3. Fast path never bypasses security, Governance, output validation or required audit.
4. Missing policy, principal, handler or required approval fails closed.
5. Retry is bounded and idempotency-aware; no unbounded loops or duplicate external writes.
6. Governance returns decisions; Synthesis owns plan revision.
7. Provider failure leads to a verified fallback or typed safe failure, never fabricated success.
8. Secrets and unfiltered sensitive payloads do not enter audit metadata.
9. Evolution produces proposals; publication and activation require explicit review.
10. Architecture diagrams and documentation are not evidence of implementation or passing tests.

## 10. Related documents

- [Runtime architecture & collaboration map](OPENMIND_RUNTIME_ARCHITECTURE.md)
- [Implementation roadmap](OPENMIND_IMPLEMENTATION_ROADMAP.md)
- [Governance](GOVERNANCE.md)
- [MVP baseline](MVP_BASELINE.md)
- [Request envelope schema](../schemas/platform-request-envelope.schema.json)
- [Unified Memory](UNIFIED_MEMORY.md)
- [Documentation index](README.md)


## Runtime integration implementation

The repository now includes an executable orchestration boundary at
`library/agent_systems/unified_runtime/index.js`. It composes request
authentication binding, platform profiling, ingress checks, plan generation,
specialist and bot proposal collection, context synthesis, bounded governance
revision, HostAgent execution, and output egress through injected adapters.

The HostAgent exposes `runApprovedPlan()` for exact-plan execution. A trusted
`verifyApprovedPlan` callback is mandatory; it must bind the authenticated
principal, execution request ID, original plan request ID, governance allow decision, immutable SHA-256 plan digest and verified approval reference.
After that verification, HostAgent reuses its existing per-capability
authorization, explicit read/write policy, write-approval, safety-invariant,
audit, and DAG execution checks. The unified runtime does not fall back to a
fresh HostAgent re-plan.

Deterministic adapter tests cover authenticated-principal mismatch, ingress
denial, governance denial, bounded revision, audit outage, and the
digest-bound HostAgent execution boundary. This is an integration layer, not
proof of production deployment: real platform/security adapters, durable
ledger infrastructure, provider credentials, deployment isolation, and
operational policies remain environment-specific.


## Proxy, platform and multimodal implementation status

### Model API gateway

The canonical generative API is `library/adapters/generative_runtime/`. Text inference uses the native OM-0 worker through `ModelProviderRouter`; `library/adapters/model_gateway/server.js` and `openai-compatible-provider.js` are retired fail-closed compatibility boundaries. The generative API still applies bounded body size, principal binding, rate limits, audit and request cancellation. It does not forward model requests to an upstream URL.

Start the authenticated generative API with the reviewed host adapter. The host must
mount a verified OM-0 checkpoint, supply the local Python/PyTorch runtime and supervise
the process; no model gateway token or upstream model URL is configured.

### Platform ingress

`PlatformAdapterRegistry` and `createStandardPlatformAdapterRegistry()` provide standard ingress slots for Web, iOS, Android, CLI and Automation. Each source requires its own host-injected authenticator. `UnifiedRuntime.handlePlatformRequest()` is the direct adapter contract. The registry does not implement platform identity providers, mobile SDKs or token issuance; those remain host integrations.

### Audio, image and video — frozen

The media-routing design below is retained only as historical/reference material. Audio, image and video are **FROZEN** in the current product scope. Do not register modality handlers, install Transformers.js media pipelines, expose media inference endpoints or route assets to specialist models. The canonical runtime currently accepts text-only AI requests. This document must not be used as approval to activate the earlier media design.

### Verification boundary

Unit and integration tests cover the in-repository contracts. They do not prove that production credentials, platform identity systems, asset stores, speech/vision models, video/document parsers, network isolation or deployment monitoring have been provisioned. Catalog entries remain disabled where host configuration is mandatory.


## Unified Generative Runtime integration update (2026-12)

The earlier statement that UnifiedRuntime was separate is superseded: `OpenMindGenerativeRuntime` now constructs `UnifiedRuntime` by default and routes public `handle()` / `handlePlatformRequest()` requests through it. The pipeline classifies tasks as `respond`, `plan` or `execute`; only execute can reach HostAgent. Execution is a two-phase handoff: planning returns `planDigest`, `planRequestId` and `goalDigest`; the execute request must carry the unchanged plan reference in `context.hints.approvedPlan`. Execution requires both the host approval verifier and HostAgent's exact-plan verifier, followed by the existing per-capability authorization and write-approval checks.

Concrete `PlatformProfiler` and `IngressSecurityProxy` modules now enforce allowlisted source/intent, synchronous mode, tenant-scope policy (required by the deployment template), bounded request sizes and opaque asset references. These are application ingress controls, not a network firewall or WAF.

`PostgresAuditLedger` provides a shared per-scope chain head with transactional row locking, append-only event rows and verification. A PostgreSQL service test now exercises concurrent writers and tamper detection. The deployment initializes separate database administrator/runtime roles; the runtime role cannot update or delete audit events.

Provider-backed media adapters are available for image description, audio transcription/synthesis and text-based documents. PDF parsing and video frame extraction remain explicit host adapters. The deployment baseline includes a hardened Node container, loopback-only HTTP binding, Docker Compose, a required host-authentication extension, a required HostAgent extension, PostgreSQL and provider readiness checks.

Repository CI now validates the application tests, real PostgreSQL ledger integration, Docker Compose configuration and container image build. It does not deploy the service or verify external identity/execution extensions, provider credentials, TLS/WAF, live tenant isolation, backup recovery, load behavior or penetration-test results. Those remain release gates, not claims of completed production certification.
