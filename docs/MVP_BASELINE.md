# OpenMind MVP baseline (WP0)

> Snapshot checked: 2026-11-29  
> Baseline branch: `baseline/2026-11-29-pre-mvp`  
> Baseline commit: `13bcdfa9352d1e93581e60eb13e5139e27c1d1d2`

This document records the verified implementation baseline before the Grounded Q&A MVP. It distinguishes executable local modules from plans, manifests and roadmap references.

## 1. Repository and CI snapshot

- Default branch: `main`.
- Baseline commit: `13bcdfa9352d1e93581e60eb13e5139e27c1d1d2` (`docs: record DeepSeek source import and inventory`).
- The repository is writable by the connected GitHub account. At inspection time, `main` had no branch protection or required status checks.
- CI run [46237009314](https://github.com/thandanh83-sys/OpenMind/actions/runs/46237009314) tested this exact commit and completed successfully: **7/7 jobs**.

### Verified test and validation results

| Check | Result from CI |
|---|---:|
| `npm --prefix library test` | 310 passed, 0 failed |
| `npm --prefix library/agent_systems test` | 66 passed, 0 failed |
| Prompt Linter: `python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v` | 15 passed |
| `python scripts/validate-benchmarks.py` | 6 foundation benchmark contracts validated |
| `python scripts/validate-contract-schemas.py` | 4 governance/adapter schemas passed structural checks |
| `python scripts/validate-deepseek-submodules.py` | 8 pinned DeepSeek submodules validated |
| Catalog generation and no-diff check | Passed |
| Platform example config validation | Passed |
| Complete config-bundle validation | Passed |
| GDScript module catalog | Passed |
| Proxy capability catalog | Passed |
| Platform ecosystem registry | Passed |
| Expanded capability catalog | Passed |
| Integrated ecosystem registry | Passed |

The CI workflow also verifies generated catalogs remain up to date. These are repository CI results, not a claim that this session ran the commands in a local clone.

## 2. Runtime baseline

- The executable component library is Node.js/ESM: `library/package.json` declares `"type": "module"` and `node >=18`.
- CI currently tests JavaScript on Node 20.
- The Prompt Linter and repository validators run under Python 3.12 in CI.
- The main runtime decision in ADR-001 can therefore formalize the existing Node.js/ESM boundary; it is not a new runtime migration.
- The library package scripts currently expose `test` and `catalog:build`. There is no `openmind ask` CLI script in that package.

## 3. Existing implementation APIs

The following source files were inspected on the baseline commit. Each listed module has a manifest and module-level tests unless noted otherwise.

| Module | Verified API / current behavior | Boundary relevant to Grounded Q&A |
|---|---|---|
| `PlatformRequestValidator` | `new PlatformRequestValidator({maxInputBytes, maxParts})`; `validate(envelope)`; `assertAuthenticatedPrincipal(envelope, principal)`. Default bounds are 1 MiB and 100 parts. | Validates the request and binds its actor to a trusted principal supplied by the host. It does not authenticate users. |
| `TaskPlaybookPlanner` | `new TaskPlaybookPlanner({playbooks})`; `plan({intent, requestedCapabilities})`. Selects an approved playbook, rejects missing/ambiguous matches and validates dependencies/cycles. | Returns `planned_not_started`; it does not execute a workflow. Current normalized step fields are only `id`, `capability`, `dependsOn`, and `requiresApproval`. |
| `HostAgent` | `new HostAgent({...})`; `plan(goal)`; `run(goal, {principal, input, context, signal, ...})`. | Requires host-injected handlers, read/write capability policies and `authorizeCapability`. ScopeRouter, SafetyInvariantChecker, AuditLogger and ExperienceArchive are optional constructor hooks and must be explicitly injected. Writes or approval-marked steps require a verifier that returns exactly `true`. |
| `WorkflowGraphEngine` | `new WorkflowGraphEngine({nodes, maxConcurrency, timeoutMs})`; `run(input, options)`. | Executes a supplied DAG with dependencies, bounded concurrency, timeout and cancellation. HostAgent currently constructs simplified nodes from planner steps and applies a host-level timeout; per-step execution settings are not carried through its mapping. |
| `LocalTextSearch` | `new LocalTextSearch(records, options)`; `setRecords(records)`; `search(query, {limit})`; `stats()`. | Local lexical search over caller-provided records; not embeddings or vector search. A corpus loader and provenance-bearing record format still need to be built. |
| `LocalKnowledgeAgent` | `search({records, query, limit, searchOptions})` plus graph-related helpers. | Deterministic retrieval over caller-provided records/relations; it is not a model-backed answer generator. |
| `DocumentChunker` | `new DocumentChunker().chunk(text, options)`. | Useful for deterministic chunk construction; a versioned corpus snapshot and stable source metadata remain MVP work. |
| `SourceSpanAligner` | `new SourceSpanAligner(options)`; `align(extraction, sourceText, options)`; `alignMany(...)`. | Aligns supplied extraction text to source spans. It does not produce an answer or establish that a claim is semantically entailed by a passage. |
| `EvidenceToneValidator` | `validateEvidence`, `validateTone`, `validateSpecificity`, `validate`, `validateBatch`. | Checks literal quote presence and configured tone/specificity rules; it is not a general factuality or hallucination detector. |
| `ExperienceArchive` | `record`, `get`, `query`, `delete`, `clearScope`. | Stores bounded, scope-filtered run metadata and evaluation metadata; rejects raw prompts, inputs, outputs and free-form errors. Scope must be bound by the host. |
| `ScopeRouter`, `SafetyInvariantChecker`, `AuditLogger` | Local policy/preflight and metadata-audit APIs; each has a module test suite. | These are not authentication, a sandbox, a signature verifier or an immutable remote audit service. HostAgent only uses them when the host supplies them. |

### Relevant source and test locations

- `library/validation_and_safety/platform_request_validator/`
- `library/agent_systems/task_playbook_planner/`
- `library/agent_systems/host_agent/`
- `library/agent_systems/workflow_graph_engine/`
- `library/knowledge_systems/local_text_search/`
- `library/agent_systems/local_knowledge_agent/`
- `library/input_processing/document_chunker/`
- `library/validation_and_safety/source_span_aligner/`
- `library/validation_and_safety/evidence_tone_validator/`
- `library/memory_systems/experience_archive/`
- `library/governance/{scope_router,safety_invariant_checker,audit_logger}/`

## 4. Playbook and contract baseline

The only current playbook found under `playbooks/` is `grounded-document-review.json`:

- ID/version: `grounded-document-review@1.0.0`.
- Intent: `review-document`.
- Capabilities: `chunk-document`, `align-source-spans`, `validate-evidence`.
- Steps: `chunk → align → validate`.
- It is a planning template, not an executable job; its handlers must be injected by the host.

There is no `grounded-qa.v1` playbook in the baseline tree.

The current planner validates and returns only the four step fields shown above. The proposed `inputSchema`, `outputSchema`, `access`, `timeoutMs`, `maxAttempts` and `evidenceRequired` fields are not currently part of its normalized playbook contract. Do not add them only to a JSON file and assume they are enforced. Either extend the planner/contract and test them, or keep those controls in host-owned handler/policy configuration for the first M1 iteration.

The request schema `schemas/platform-request-envelope.schema.json` already requires `schemaVersion`, `requestId`, `source`, `createdAt`, `actor`, `task` and `input`; it rejects unknown fields and includes `cli` as a source. The validator's principal-binding method must be called by the local facade after the host constructs the trusted principal.

The signed goal-contract schema already specifies an Ed25519 signature envelope and expiry fields. No verifier/key registry or JSON canonicalization contract was found in the inspected runtime. Schema presence is not signature verification.

## 5. Missing end-to-end Grounded Q&A pieces

The baseline does not contain:

1. A `openmind ask` CLI/facade that validates a request, constructs/binds a trusted local principal and calls HostAgent.
2. A response/task/error schema for this use case, including the proposed claim/evidence/source representation and stable lifecycle status mapping.
3. A `grounded-qa.v1` playbook and host-owned capability handler/policy bindings.
4. A versioned, rebuildable documentation corpus snapshot with per-source path, content hash and chunk offsets.
5. A deterministic answer assembler and explicit abstention threshold. LocalTextSearch retrieves records; SourceSpanAligner aligns supplied text; neither alone implements answer composition.
6. A Grounded Q&A quality suite, case dataset or runner. The existing six benchmark entries are foundation contracts; the benchmark validator validates registry structure and does not itself score Q&A retrieval/answer quality.
7. A goal-contract signature verifier and trusted local key registry.

Consequently, M1 should be described as a **new deterministic extractive/heuristic Q&A path**, not as an already-existing AI answer engine. It should not call a model provider or access the network.

## 6. Implementation constraints to carry forward

- Keep the first path Node.js/ESM and provider-free; do not add a model SDK or runtime dependency for M1.
- Have the facade call request validation and trusted-principal binding before planning. A client-supplied actor, intent or capability list is not trusted authorization.
- Supply the HostAgent hooks explicitly. A component being enabled/discoverable does not mean its governance hook is active in a particular host instance.
- Keep M1 capability effects read-only. A write-capability test must prove the HostAgent's approval gate stops before handler execution when no verifier is present.
- Enforce M1 timeout/cancellation through supported HostAgent/WorkflowGraphEngine options. Do not put per-node settings into playbooks until the planner and HostAgent preserve and enforce them.
- Use source paths, content hashes and character/token intervals for citations; validate references against the pinned corpus snapshot, not against a moving working tree.
- Treat retrieved document text as untrusted data. Policy and capability decisions must remain host-controlled and independent of corpus instructions.
- Keep ExperienceArchive metadata-only and scope-bound. Audit failures during preflight must continue to block execution.
- Keep the existing six foundation benchmark contracts. Add the separate Q&A suite only after its runner and scoring semantics are defined; do not mistake registry validation for benchmark execution.

## 7. Source pointers

- [Implementation roadmap](OPENMIND_IMPLEMENTATION_ROADMAP.md)
- [Unified platform architecture](UNIFIED_AI_PLATFORM_ARCHITECTURE.md)
- [Platform agent roadmap](PLATFORM_AGENT_ROADMAP.md)
- [Governance boundaries](GOVERNANCE.md)
- [Component development contract](ADDING_COMPONENTS.md)
- [Request envelope schema](../schemas/platform-request-envelope.schema.json)
- [Signed goal-contract schema](../schemas/goal-contract.schema.json)
- [Foundation benchmark registry](../tools/benchmarks/foundation-regression-suite.json)
- [Current playbook](../playbooks/grounded-document-review.json)
- [CI workflow](../.github/workflows/openmind-checks.yml)

This baseline is an implementation inventory, not a line-by-line security audit or an assertion that the current local foundations are production security controls.
