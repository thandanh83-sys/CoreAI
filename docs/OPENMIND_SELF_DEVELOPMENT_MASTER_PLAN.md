# OpenMind — Self-Development and Capability Fusion Master Plan

**Status:** active development direction; architecture and experiment plans are not production deployment claims.  
**Repository baseline:** updated during the 2026-11-30 native-first consolidation; see the current file inventory for the exact snapshot SHA.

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

The starting verified parent tree contained **780 tracked file blobs and 64 submodule gitlinks**. The current file map adds its own catalog, documentation, validator and experimental AI ensemble artifacts; the exact updated totals are maintained in [the live inventory](OPENMIND_FILE_INVENTORY.md). The complete Git tree is not truncated. Submodule internals are separate repositories and are not expanded into the parent tree inventory.

Current verified repository foundations include:
- 65 component manifests, 64 enabled components;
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

The matrix contains **54 proposed experiments**. The analyzer validates references and readiness but does not execute experiments. The collision candidate generator separately enumerates component pairs and bot-to-bot pairs; generated candidates are not runtime integrations. See [Capability Fusion Lab](../experiments/capability-fusion-lab/README.md), [matrix.json](../experiments/capability-fusion-lab/matrix.json), and the [AI breadth map](OPENMIND_AI_BREADTH_MAP.md).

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
- Nine task bot blueprints: mapped to OpenMind-native component compositions; still blueprint-only, not executable bot instances.
- Per-file architecture map: each tracked file has a stable ID, entity class, declared/inferred I/O and composability evidence; 30 unmatched `library/` paths are explicitly flagged for content review.
- Native AI×AI experiment: KNN + Decision Tree probability averaging, bounded to eight estimators and tested for invalid probability outputs.
- Bot blueprint mapping: 38 distinct native component IDs referenced; all IDs checked against the current component catalog.
- Collision candidate generation: added for same-type, same-category, cross-category components and all 36 bot-to-bot pairs; candidates remain unexecuted.
- Fusion experiment matrix: 54 hypotheses, machine-checked for reference readiness; 38 are eligible for review, 15 are adapter/source-gated and 1 is blocked by a disabled component at the current snapshot.
- Candidate generator: creates systematic pairwise collision candidates and reports blocked/missing references without executing them.
- Local extractive grounded-QA primitive: `LocalKnowledgeAgent.answerExtractive()` now composes lexical retrieval, document chunking, exact source-span alignment, literal-quote validation and response normalization; it is a no-LLM, per-call prototype, not an end-to-end CLI or governed bot.
- End-to-end multi-bot runtime: not yet established.
- Live provider adapters, shared gateway, distributed memory and proxy runtime: not established.
- External source collection: frozen by project policy; future work prioritizes native adaptation and original implementation.


## 12. AI breadth and selection discipline

The [OpenMind AI Breadth Map](OPENMIND_AI_BREADTH_MAP.md) defines AI as a system spanning representation, perception, learning, knowledge, memory, reasoning, agents, orchestration, tools, platforms, network/proxy infrastructure, governance and operations. It distinguishes same-layer composition from cross-layer composition and explains why platform/proxy catalogs are not active services.

The second fusion wave adds 22 hypotheses. The analyzer treats **any declared future adapter or source-only module as gated**, even if every native component exists. This prevents future integrations from being mislabeled as ready.

A combination survives only when it beats a baseline on declared metrics, passes failure-injection and security tests, preserves provenance and can be rolled back. No agent may approve its own policy or silently modify its own governing code.


## 13. Native bot compositions and collision generation

The nine bot entries in `agents/bots/registry.json` now distinguish **native composition** from **research references**:
- `native_composition.component_ids` is the set of OpenMind-owned components proposed for that bot.
- `native_composition.registered_agent_ids` lists only agent manifests that actually exist in `CATALOG/discovered-agents.json`.
- `native_composition.capability_gaps` records missing abilities rather than hiding them.
- `research_reference_modules` preserves historical upstream names as archive references only; these are not runtime dependencies.

The mapping covers Research Analyst, Study Tutor, Software Engineer, Document Analyst, Content Studio, Voice Assistant, Multimodal Observer, Project Coordinator and Robotics Researcher. It does not claim that each bot can perform its full mission end to end. For example, native ASR/TTS, PDF/DOCX parsing, sandboxed code execution, multimodal inference, distributed queues and robotics adapters remain gaps.

`experiments/capability-fusion-lab/candidate-generator.mjs` enumerates **7,469 relationship records, separated into 1,900 candidate hypotheses, 5,465 reference-only relations, 95 already-declared blueprint relations and 9 blocked disabled-component relations**:
- 1,319 component-pair hypotheses across same-type, same-category and selected cross-category collisions;
- 36 bot-to-bot pairs;
- 585 bot-to-component relations not blocked by a disabled component (including already-declared blueprint relations);
- 45 bot-to-agent pairs;
- 72 bot-to-platform-group pairs;
- 63 bot-to-proxy-group pairs;
- 56 platform-group-to-proxy-group pairs;
- nine per-bot native-reference audits.
- same-category component pairs;
- cross-category pairs selected from an explicit interaction map;
- every bot-to-bot pair derived from native compositions (9 choose 2 = 36).

The generator records missing/disabled references, duplicate IDs inside bot blueprints, invalid platform/proxy component references, direct dependency evidence, shared declared capabilities, participating categories, component status, and capability gaps. It distinguishes dependency-backed pairs from weak category/type heuristics. The current registry has 37 native component dependency edges, of which 32 occur inside generated component-pair hypotheses. It sets `executed: false` and `promotion_status: NOT_EVALUATED`. This is deliberately a **candidate generator**, not an execution engine. It must never imply that a combination is operational merely because its IDs exist.

## 14. Inventory and development discipline

The current parent repository has **829 tracked file blobs and 64 submodule pointers**. The submodule internals are not part of the parent file count. Every tracked path is classified in [OPENMIND_FILE_ARCHITECTURE.md](OPENMIND_FILE_ARCHITECTURE.md); the complete paths and pins are in [OPENMIND_FILE_INVENTORY.md](OPENMIND_FILE_INVENTORY.md) and [repository-file-inventory.json](../CATALOG/repository-file-inventory.json).

No new upstream repository is added by default. New development should:
1. Start from a specific capability gap in the native catalog.
2. Inspect the relevant existing component contracts, tests and dependencies.
3. Prefer composing existing components before creating a new one.
4. Build new native components only when responsibilities are genuinely missing.
5. Generate candidate collisions and prioritize those with clear, testable hypotheses.
6. Inject failures and compare candidate behavior to a simple baseline.
7. Keep only improvements supported by reproducible tests and metrics.
8. Record rejected combinations and the reason, so the same dead end is not repeatedly explored.

The strongest final system is not the largest combination. It is the smallest coherent composition that reliably covers the task, exposes its limits, handles failure and remains governable.


## 15. File-level map and promoted native AI-to-AI component

The file-level architecture map is in `CATALOG/file-architecture-map.json`. It covers all 787 tracked parent-repository paths and records stable file IDs, entity classes, roles, manifest ownership, input/output declarations, composability and evidence level. 30 unmatched `library/` paths are explicitly marked `Unknown`; review their contents before assigning runtime responsibilities. 64 submodule pointers are separate pinned references and their inner files are not part of this count.

The native AI × AI composition is now an official library component at `library/machine_learning/probability_averaging_ensemble/`; `experiments/capability-fusion-lab/native-ensemble.mjs` remains a compatibility entrypoint:
- `KNearestNeighborsClassifier` + `DecisionTreeClassifier`;
- probability averaging across two independently fitted classical ML estimators;
- a maximum of eight estimators, unique IDs and positive finite weights;
- consistent scalar class labels and normalized finite probabilities;
- fail-closed behavior if an estimator fails or returns malformed probabilities.

This is now a registered library component, `probability-averaging-ensemble`, after its deterministic 40-holdout synthetic benchmark scored 3,225/3,600 correct versus 3,213/3,600 for KNN and 3,176/3,600 for Decision Tree. The 0.33 percentage-point lift over the best baseline is specific to that synthetic suite; production selection still requires domain data, calibration, latency and resource benchmarks, plus human review.


## 16. Extractive grounded-QA foundation

The first OpenMind implementation slice reuses native components rather than importing another framework:
- `LocalKnowledgeAgent.answerExtractive()` accepts caller-provided read-only documents, a query and a caller-declared Git commit reference.
- Each supplied document's SHA-256 is recomputed before retrieval. Source sentences are returned only after exact character-span alignment against the supplied content; claims point to a source ID and span.
- The response is assembled only from source sentences. If lexical query-term coverage is below the configured threshold, the method returns `needs_input` with no claims or citations.
- The coverage value is a lexical retrieval heuristic, not confidence, semantic entailment or factuality. `EvidenceToneValidator` checks literal quote presence; it does not prove that a sentence logically supports an arbitrary claim.
- The Git commit reference and source path are caller-declared metadata. This primitive does not resolve the path against that commit, load repository files, persist a corpus, expose a CLI, or run through HostAgent governance. It must not be called a completed Grounded Q&A product.
- No model, network, provider credential, external write or new runtime dependency is used.

Promotion requires a repository-pinned corpus loader that independently binds paths and content hashes to a commit, a CLI/facade that validates the request and trusted principal, HostAgent scope/safety/audit hooks, stable response/error schemas, and a held-out QA suite including injection, unsupported questions and citation integrity. Until those parts pass, the current slice remains a deterministic retrieval/extraction prototype.
