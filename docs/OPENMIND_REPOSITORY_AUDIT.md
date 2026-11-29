# OpenMind Repository Audit

> Audit snapshot: **2026-11-29** · Branch: `main` · Baseline commit: `48399e93e0576bc698aeac4e880de2e3f7aa541f`

## 1. Verified repository state

| Area | Verified state |
|---|---:|
| Recursive Git tree | 547 tracked files; 225 directories; response not truncated |
| `library/` | 203 tracked files |
| `sources/` | 300 tracked files |
| Enabled component manifests | 47 / 47 |
| Active agent manifests | 5 |
| Component types | 20 modules · 21 systems · 5 agents · 1 adapter |
| `CATALOG/modules.json` | 55 historical/research records, not active runtime components |
| Functional source groups | 11 |
| OpenAI upstream tree inventories | 8,544 unique tracked blobs indexed across 6 repositories |
| Selected OpenAI source snapshot files | 36; not full upstream mirrors |

The active inventory is read from `CATALOG/discovered-components.json` and `CATALOG/discovered-agents.json`. The module ledger is a historical/research catalogue and must not be used as a count of live runtime components.

### CI baseline

- Current baseline commit `48399e93e0576bc698aeac4e880de2e3f7aa541f`: GitHub Actions run [46227503323](https://github.com/thandanh83-sys/OpenMind/actions/runs/46227503323) completed with **success**.
- The preceding source/hygiene validation run [46227467925](https://github.com/thandanh83-sys/OpenMind/actions/runs/46227467925) also completed with **success**.
- Earlier failed runs were followed by corrective commits and successful runs; a failed CI attempt is not evidence that a commit failed to reach `main`.

## 2. Repository structure and readability

The main directories already have clear responsibilities:

- `library/`: active, manifest-driven components.
- `sources/`: archived upstream snapshots, never scanned or executed by the component registry.
- `CATALOG/`: generated component/agent inventories, provenance and overlap decisions.
- `docs/`: architecture, source reviews, import status and AI development history.
- `schemas/`, `configs/`, `prompts/`, `playbooks/`, `knowledge/`, `experiments/`: contracts and curated platform material.

The root README is already a concise navigation page and reports the verified 47/5 inventory. This audit adds a direct link to this document rather than duplicating the README's architecture summary.

### Source naming

All 11 source directories already use kebab-case capability names rather than upstream repository names:

| Local capability directory | Upstream project | Intended use |
|---|---|---|
| `vietnamese-knowledge-and-retrieval/` | `thandanh83-sys/van_hien` | Vietnamese NLP, local knowledge retrieval, conversation context |
| `prompt-quality-evaluation/` | `thandanh83-sys/Prompt` | Prompt classification, rubric/rule evaluation and report validation |
| `game-content-validation/` | `thandanh83-sys/Plants-vs.-Zombies` | Game data contracts and deterministic content QA |
| `simulation-agent-behavior/` | `thandanh83-sys/Dungeon` | Needs, state transitions and simulation behavior |
| `document-extraction-grounding/` | `google/langextract` | Document extraction, source spans and grounding |
| `continuous-work-orchestration/` | `openai/symphony` | Work-item orchestration and workspace lifecycle patterns |
| `agent-runtime-framework/` | `openai/openai-agents-python` | Agent runner, tools, handoffs, guardrails, sessions and tracing |
| `model-api-client-contracts/` | `openai/openai-python` | Typed API client, Responses and speech request contracts |
| `ai-workflow-reference-library/` | `openai/openai-cookbook` | Evaluation, security, tracing, RAG and voice examples |
| `open-weight-model-runtime/` | `openai/gpt-oss` + Open Models | Open-weight inference and Harmony/tool-serving references |
| `speech-generation-interface/` | `openai/openai-fm` | Text-to-speech UI, voice catalogue and API example |

The upstream identity, source URL, pinned commit and license status belong in `CATALOG/repositories.json`, not in the local directory name. The existing naming scheme is appropriate; no unnecessary rename was made.

### Stale path repaired

A code search found one remaining stale path: `library/prompt_engineering/prompt_linter/README.md` pointed to `sources/Prompt/`. The actual snapshot is `sources/prompt-quality-evaluation/`. This reference is corrected in this audit commit.

No live source folder or tracked reference was found for `sources/van_hien/`, `sources/Dungeon/`, `sources/Plants-vs.-Zombies/` or `sources/google-langextract/`. Historical mentions of `sources/vendor/google-langextract/` in the AI log describe the earlier move and are retained as historical records, not live paths.

## 3. Consolidation and shared responsibilities

The active modules do not have a proven exact duplicate based on their contracts and inspected entrypoints. The right cleanup is to keep single-purpose primitives and make facades call them, not to collapse all similarly named systems into one oversized agent.

| Capability group | Keep separate because | Composition rule |
|---|---|---|
| Intent dispatch, work-item dispatch, playbook planning, DAG execution, sequence scheduling | They decide different things: which agent, which queued work item, which reviewed plan, how to execute a dependency graph, or how to run a simple ordered sequence | Connect using explicit work-item/plan contracts |
| Event bus and request-response bus | Pub/sub notification differs from correlated request/reply | Reuse message-envelope conventions only if a shared transport contract is introduced |
| Prompt Linter core and Prompt Linter agent | Deterministic rules/scoring vs registry-facing facade | Keep rule logic in the core; keep agent wrapper thin |
| Game content validator and Game Content QA agent | Validation primitives vs intent-facing agent wrapper | Agent delegates to validator; do not duplicate rules |
| Local text search, knowledge graph, JSON registry/cache and Local Knowledge Agent | Lexical ranking, graph traversal, structured indexing/cache and orchestration have different data contracts | Agent composes search and graph; storage stays independent |
| Conversation, task, spatial and versioned memory | Different retention, persistence and domain scope | Keep explicit memory interfaces; do not create an opaque universal store |
| Utility Engine, State Assessment Engine and Needs-Driven Utility Agent | Action/metric calculations vs state scoring vs agent facade | Agent composes the two independently tested primitives |
| Condition Engine, Dialogue Rule Engine and Objective Evaluator | Shared predicate evaluation vs dialogue selection vs objective progress | Consumers reuse Condition Engine; objective evaluation remains separate |

The state/utility group has been added to `CATALOG/duplicates.json` with the responsibilities checked against the current entrypoints. No active component was deleted or merged solely because its name overlaps another component.

## 4. OpenAI source review and reuse decisions

The complete upstream tree indexes are stored in `sources/research-source-indexes/`. They record upstream paths, blob SHAs and sizes. They are not a copy of all upstream source contents and do not mean that every upstream line has undergone a manual correctness/security audit. The local OpenAI snapshots contain 36 selected files.

| Upstream | Local source group | Useful patterns for OpenMind | Decision |
|---|---|---|---|
| Symphony | `continuous-work-orchestration/` | Eligibility, blockers, claims, retries, bounded concurrency and reconciliation | The deterministic `WorkItemDispatchPlanner` already adapts the policy layer. Keep tracker integrations, Codex App Server, workspace creation and long-running Elixir orchestration reference-only until isolated runtime and authorization contracts exist |
| Agents SDK (Python) | `agent-runtime-framework/` | Agent/tool contracts, handoffs, input/output guardrails, runner lifecycle, sessions and tracing | Use as design reference. Do not import the Python SDK into the current JavaScript library or create another agent registry |
| OpenAI Python SDK | `model-api-client-contracts/` | Typed request/response boundaries, HTTP error normalization, pagination/streaming, timeout/retry conventions and audio resource boundary | Keep provider-specific SDK/transport outside provider-independent core. Add a separately tested optional adapter only after the provider contract and secret boundary are implemented |
| OpenAI Cookbook | `ai-workflow-reference-library/` | Evaluation, security review, trace persistence, RAG and voice-agent examples | Cherry-pick individual patterns only after dependency/security review; do not bulk-copy notebooks, media or example applications |
| gpt-oss / Open Models | `open-weight-model-runtime/` | Optional local inference backend, Harmony messages, tool-call shape and compatible serving interface | Keep as an optional backend behind the model-provider interface. Do not store model weights or mark inference active without a tested deployment/runtime |
| OpenAI.fm | `speech-generation-interface/` | TTS request lifecycle, voice catalogue, browser playback and speech UI | Keep as a separate speech UI/API reference; do not merge a Next.js demo into the provider-neutral component library |

### Licensing and redistribution

- The reviewed OpenAI source records identify Symphony and gpt-oss as Apache-2.0, Agents SDK and Cookbook as MIT, OpenAI Python SDK as Apache-2.0, and OpenAI.fm as MIT. The Python SDK license label was previously corrected; it must not be relabelled MIT.
- The legacy project sources `van_hien`, `Prompt`, `Plants-vs.-Zombies` and `Dungeon` have license metadata that is missing or not verified in the inspected snapshot. Keep their license status explicitly unverified and do not redistribute additional upstream code until permissions are confirmed.
- Preserve upstream LICENSE/NOTICE files and pinned commits. Keep model weights, secrets, provider credentials and unnecessary binary datasets out of the repository.

## 5. Current runtime boundaries

- `ModelProviderRouter` selects an adapter supplied by the host; it does not itself call OpenAI, read API keys, make HTTP requests, retry, or perform failover.
- `WorkflowGraphEngine` executes a supplied DAG; `TaskPlaybookPlanner` chooses and validates a curated plan; `WorkItemDispatchPlanner` selects eligible queued work; `AgentPipelineOrchestrator` dispatches registered agents. These are not interchangeable.
- Local text search uses deterministic lexical/TF-IDF ranking, not vector embeddings. The local knowledge agent is a retrieval facade, not a model-inference agent.
- The source archive remains reference-only. Only reviewed OpenMind-native implementations with manifests, contracts and tests belong in the active registry.

## 6. Git, uncommitted files and audit limits

The remote `main` branch exposes committed Git objects and Actions runs only. It cannot reveal files that exist only in a developer's local working tree, local staging area, or files never pushed. Therefore:

- The remote baseline and latest commit are verified; a clean local `git status` is **not** asserted.
- Historical CI failures that were corrected are documented; no failed commit or unmerged patch was found from the remote state examined.
- The source indexes establish complete upstream tree/path inventories for the pinned revisions, but they do not prove line-by-line review of all 8,544 upstream blobs.
- The 547-file repository audit checked the recursive tree, manifest/catalog inventory, source paths and selected overlapping implementations. It is not represented as a full manual code review of every line in every file.
- Runtime tests were not executed on a local checkout in this session. The cited GitHub Actions baseline is the verified test evidence.

## 7. Changes made in this audit

1. Fixed the stale Prompt Linter source path.
2. Added this repository audit and linked it from the root README.
3. Added the state-scoring/utility/agent-facade boundary to the duplicate audit.
4. Appended a timestamped, evidence-based entry to `docs/AI_DEVELOPMENT_LOG.md`.

No source code from upstream was copied wholesale, no license status was guessed, and no active runtime component was deleted without evidence.


## 8. Implementation-level helper consolidation

After the baseline audit, an exact duplicate pair was confirmed in `UtilityEngine` and `StateAssessmentEngine`: both contained the same non-null/non-array object predicate and finite-number predicate.

- Extracted those predicates to `library/shared/runtime_types.js`.
- Both reasoning engines now import the shared functions; `StateAssessmentEngine` keeps the same public API and validation outcomes.
- Added `library/shared/runtime_types.test.js` for null/array/primitive handling, null-prototype objects, finite numbers, NaN and infinities.
- The helper folder has no component manifest. It is an internal implementation detail, so active manifest and agent counts remain unchanged.
- Other copies of `isRecord` in components have not been mass-rewritten: their consumers span unrelated domains, and a broader migration should be performed only with subsystem-specific test coverage.
