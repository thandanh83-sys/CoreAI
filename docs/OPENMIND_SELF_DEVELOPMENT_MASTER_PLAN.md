# OpenMind — Self-Development and Capability Fusion Master Plan

**Status:** active development direction; architecture and experiment plans are not production deployment claims.  
**Repository baseline:** 6f1b38201bda26a4af2a4ed843fe56a3f15d98ad before this plan commit.

## 1. Strategic decision: stop collecting, start synthesizing

OpenMind will not add more third-party AI source repositories by default. Existing source archives are frozen as research references. New upstream imports require an exceptional written decision showing a concrete capability gap that cannot reasonably be filled by adapting existing OpenMind code.

The primary work is now:
1. inventory every tracked file and classify its actual role;
2. identify existing native capability contracts;
3. combine components across layers through small, testable interfaces;
4. measure synergy and regressions;
5. repair proven defects and remove unnecessary overlap;
6. promote only reproducible improvements into the native library.

## 2. What “AI broadly” means for OpenMind

OpenMind should understand AI as a stack of interacting disciplines, not just LLM chat or a pile of agents:

- **Representation and perception:** text, code, documents, images, audio, video, structured data and sensor streams.
- **Learning:** classical ML, neural models, embeddings, fine-tuning, reinforcement learning and feedback evaluation.
- **Knowledge:** ingestion, provenance, lexical search, graph relations, vector retrieval, memory and source-grounded answers.
- **Reasoning and decision:** classification, rules, constraints, utility, planning, uncertainty, hypothesis testing and verification.
- **Agents:** roles, goals, task decomposition, tools, handoffs, memory, bounded autonomy and collaboration.
- **Execution systems:** runtimes, workflow DAGs, queues, events, retries, cancellation, persistence and observability.
- **Models and providers:** model selection, inference adapters, multimodal backends, local/cloud routing and resource management.
- **Platforms and interfaces:** Web, iOS, Android, CLI, desktop, automation and device adapters.
- **Network and proxy infrastructure:** authenticated API gateways, allowlisted egress, caching, rate limiting, circuit breakers, DNS policy, transport adapters and telemetry.
- **Governance:** identity, permissions, data boundaries, approval, audit, privacy, threat modeling and safe evolution.

A capability can exist at one layer without the entire end-to-end product capability being implemented. Every catalog entry must retain that distinction.

## 3. Repository truth at the starting snapshot

The first audited tree contained 769 tracked parent-repository file blobs and 64 submodule gitlinks. After adding the inventory, fusion lab, development plan and cross-layer integration tests, the current tree contains **777 tracked file blobs and 64 submodule gitlinks**. Submodule internals are separate repositories and are not expanded into the parent tree inventory.

Current verified repository foundations include:
- 64 component manifests, 63 enabled components;
- 5 registered native agent manifests;
- 48 pinned AI ecosystem source submodules and 17 metadata-only AI references;
- 9 task-bot blueprints in `agents/bots/registry.json`, not 9 running bots;
- platform and proxy taxonomies of 200 entries each, not 200 installed integrations or live proxies.

The full file list is in [OpenMind File Inventory](OPENMIND_FILE_INVENTORY.md) and machine-readable form in [repository-file-inventory.json](../CATALOG/repository-file-inventory.json).

## 4. Native-first architecture

```text
Clients / approved platform adapters
             |
Authenticated Gateway + Request Contract
             |
HostAgent + Governance
             |
Intent / Capability Router
             |
Task Planner + WorkflowGraphEngine
             |
Capability Composition Planner
       /       |        |        \
   Agents   Knowledge  Models   Tools/Adapters
       \       |        |        /
       Memory + Evidence + Context
             |
Verifier + Diagnostics + Audit
             |
       Response Normalizer
```

### Ownership boundaries

- **HostAgent** owns task scope, authorization callbacks, approvals and execution boundaries.
- **AgentRegistry** discovers native agents; bot profiles remain declarative until backed by real handlers.
- **WorkflowGraphEngine** executes a supplied DAG; it is not itself a free-form reasoning model.
- **Capability Composition Planner** proposes and validates component combinations; it does not execute them.
- **ModelProviderRouter** selects host-injected adapters; it does not create credentials or transport.
- **Knowledge and memory components** retain separate contracts for retrieval, graph, conversation context, bounded task history, experience and versioned state.
- **Governance** remains outside individual bots and cannot be overridden by an agent or a proxy.

## 5. Combination strategy: controlled collisions

Use three experiment classes:

1. **Intra-layer fusion:** combine components in one domain, such as lexical retrieval with graph retrieval or classifiers with clustering.
2. **Cross-layer fusion:** combine agents, memory, retrieval, reasoning, governance, providers, tools and platform adapters.
3. **Adversarial collision:** deliberately test conflicts, stale data, missing dependencies, malformed outputs, timeouts, duplicate events, policy denials, cancellation and partial failures.

The matrix contains 31 proposed experiments. See [Capability Fusion Lab](../experiments/capability-fusion-lab/README.md), [matrix.json](../experiments/capability-fusion-lab/matrix.json), and the [AI breadth map](OPENMIND_AI_BREADTH_MAP.md). The analyzer only validates references and readiness. It does not pretend to have executed the experiments.

### Required experiment record

Each experiment must state:
- hypothesis and intended new capability;
- exact native component IDs and any source-only/future adapter references;
- input/output contracts and data ownership;
- expected synergy and likely conflict points;
- failure-injection cases;
- measurable acceptance criteria;
- baseline and candidate metrics;
- decision: keep, revise, split, merge, or reject.

## 6. Platform and proxy combinations

Treat platform and proxy layers as infrastructure, not as interchangeable agents.

Initial native control-plane combination:
- PlatformRequestValidator
- ModelProviderRouter
- NetworkPolicyAgent
- ScopeRouter
- SafetyInvariantChecker
- AuditLogger

Future adapters, only when needed:
- authenticated API gateway;
- approved provider transport;
- scoped secret manager;
- allowlisted HTTP(S) egress;
- rate limiter and circuit breaker;
- cache and request deduplication;
- tracing/metrics;
- Web/iOS/Android client adapters.

The current proxy catalog is taxonomy/reference material. No live proxy service is established. Do not implement identity rotation, CAPTCHA bypass, covert interception, access-control evasion or retrying through another identity after a policy denial. Use official APIs and authorized destinations.

## 7. Bot composition policy

The nine task bots are product-level role bundles, not nine separate foundation models. Each bot should be assembled from:
- one role contract;
- one or more native agents/systems;
- retrieval and memory scopes;
- model/provider capability requirements (optional);
- allowed tool capabilities;
- workflow and output validators;
- approval and audit rules.

Bots may collaborate through typed task envelopes. They must not share unrestricted memory or credentials. A child bot cannot grant permissions to itself or another bot. The orchestrator verifies every handoff and output.

Voice, vision, speech, multimodal and robotics bots remain partially source-backed until their native adapters, model licenses, runtime requirements and tests exist.

## 8. Iterative development loop

```text
Inventory
  -> Capability map
  -> Hypothesis
  -> Small composition
  -> Unit + contract tests
  -> Failure injection
  -> Benchmark against baseline
  -> Repair or reject
  -> Regression suite
  -> Promote to library
  -> Update catalog and docs
  -> Repeat
```

Promotion requires:
- passing unit, integration and regression tests;
- no unresolved critical policy or data-boundary defect;
- reproducible benchmark showing benefit or justified maintainability improvement;
- documented limitations and provenance;
- human review for any change to autonomy, permissions, provider access or external side effects.

The EvolutionEngine and SkillForge are proposal/evaluation foundations; they must not silently rewrite, enable or publish their own code.

## 9. Priority order

### P0 — Make the repository coherent
- Keep inventory and catalog counts synchronized.
- Resolve stale historical documentation labels and paths.
- Establish one canonical capability ID and dependency graph.
- Distinguish source-only, prototype, enabled component, registered agent, configured adapter and deployed service.

### P1 — Strengthen the native core
- Contract compatibility layer for agents, tools, models, memory and events.
- Capability matcher and composition planner.
- HostAgent governance integration tests.
- Unified task trace, cancellation and error envelopes.
- Memory provenance, scope isolation and retention tests.

### P2 — Build the first end-to-end bots
- Research Analyst: local retrieval + evidence + memory + verifier.
- Study Tutor: intent + local knowledge + subject specialist + answer checker.
- Software Engineer: repository reader + planner + sandboxed tools + test verifier.
- Document Analyst: chunking + extraction + source spans + integrity validator.
- Project Coordinator: work dispatch + playbook + DAG + progress memory.

### P3 — Add authorized infrastructure adapters
- Gateway, identity, session/idempotency, provider transport and secret isolation.
- Platform clients and approved API integrations.
- Allowlisted egress, rate limits, cache, retries, circuit breakers and observability.

### P4 — Expand modality and domain coverage
- Speech ASR/dialogue/TTS, vision/document, video and multimodal inference.
- Specialized science, education, software, data and simulation workflows.
- Robotics stays simulation-first and physically disconnected until a separate safety review.

## 10. Definition of “stronger”

OpenMind is stronger only when measured against a baseline:
- accuracy and evidence coverage;
- task completion and recovery from partial failure;
- latency, memory and compute cost;
- retrieval precision/recall and citation correctness;
- tool-call correctness and permission-denial correctness;
- cross-bot handoff success;
- regression rate and reproducibility;
- privacy, auditability and operational reliability.

More files, more agents, more source repositories or more model names do not by themselves mean more intelligence.

## 11. Current execution status

- File inventory: generated.
- Native component baseline: cataloged.
- Task bot role registry: declarative only.
- Fusion experiment matrix: proposed and machine-checked for reference readiness.
- End-to-end multi-bot runtime: not yet established.
- Live provider adapters, shared gateway, distributed memory and proxy runtime: not established.
- External source collection: frozen by project policy; future work prioritizes native adaptation and original implementation.


## 11. AI breadth and selection discipline

The [OpenMind AI Breadth Map](OPENMIND_AI_BREADTH_MAP.md) defines AI as a system spanning representation, perception, learning, knowledge, memory, reasoning, agents, orchestration, tools, platforms, network/proxy infrastructure, governance and operations. It distinguishes same-layer composition from cross-layer composition and explains why platform/proxy catalogs are not active services.

The second fusion wave adds 22 hypotheses. The analyzer treats **any declared future adapter or source-only module as gated**, even if every native component exists. This prevents future integrations from being mislabeled as ready.

A combination survives only when it beats a baseline on declared metrics, passes failure-injection and security tests, preserves provenance and can be rolled back. No agent may approve its own policy or silently modify its own governing code.
