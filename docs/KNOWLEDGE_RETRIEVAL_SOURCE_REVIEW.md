# van_hien source review

## Source identity and scope

- Repository: https://github.com/thandanh83-sys/van_hien
- Branch inspected: `main`
- Source commit: `20773fd140206d99466d43082165cb46a99cd0f6`
- Recursive Git tree: 317 entries, including 299 blobs; `truncated=false`.
- The current source snapshot under `sources/vietnamese-knowledge-and-retrieval/` contains 44 selected text/code/workflow/PWA files. It is deliberately not a full repository mirror: binary assets and the full author/work/dictionary corpus are not copied.
- Review method: source-tree inventory followed by targeted reading of the entry facade, master orchestrator, core, input/parser/NLP, entity extraction, search, memory, dialogue, literary/contemplative engines, validators, all 11 specialist agent modules, DataHub, VDBus, IndexedDB dictionary adapter, PWA/offline code and relevant validation/normalization/enrichment/manifest workflows. This is a subsystem review, not a line-by-line audit of every one of the 299 source blobs.

The GitHub repository metadata inspected here did not provide a license field. Reuse/redistribution permissions therefore remain **unverified**; no license is inferred.

## Findings: architecture and actual behavior

### Application AI layer

The application is a Vanilla JavaScript/PWA system with a source-owned application state/configuration layer. The public AI facade, core cache, DataHub and master dispatcher are coupled to source globals such as `APP_DATA` and `STATE`, application UI helpers, and the source agent registry. The useful architecture is the separation between input normalization, intent selection, specialist invocation, memory/context, output normalization and knowledge lookup. The application-specific facade and global wiring were not copied into the active OpenMind runtime.

### Input and NLP

- Vietnamese normalization removes diacritics and punctuation for matching.
- NLP tools expand a configured set of abbreviations, remove stopwords and apply optional vocabulary segmentation/fuzzy correction.
- Intent parsing is phrase/rule matching over configured actions, relations and question patterns. Its numeric scores are heuristics, not calibrated confidence or learned inference.
- Entity extraction chooses matching names/aliases from the source DataHub. It is longest-phrase matching, not neural entity recognition.

These responsibilities were split into independent caller-configured components in `library/input_processing/`.

### Search and knowledge

The source search layer uses weighted exact title/alias/author/tag/mood matches, an inverted index and TF-IDF. Its fallback compares token overlap when no stronger result is found. The code comments call this semantic/fuzzy search, but it does not use vector embeddings, an embedding model or a language model.

The DataHub contains entity lookup/cache functions and graph-like relations. JSON storage/cache behavior overlaps OpenMind's existing `CachedJsonDataHub` and `JsonContentRegistry`; these were reused rather than duplicated. The relation graph and standalone text ranking were separated as new modules.

### Conversation, memory and output

- The source MemoryEngine persists conversation query text, generated answer text and entity references in browser localStorage. OpenMind does not copy this raw-text persistence behavior. Its new context memory stores only entity IDs, intent and timestamps in a bounded in-memory window; it is ephemeral and does not write to disk/localStorage.
- DialogueEngine is coupled to the source application orchestrator/context. The transferable part selected here is its bounded follow-up-question/template workflow, not a full replacement conversation manager.
- OutputAI performs application DOM/rendering and UI actions. Its rendering behavior is intentionally not ported. OpenMind receives a provider-neutral response envelope normalizer instead.

### Specialist-agent audit

The source has 11 specialist modules, but they are not 11 autonomous model-inference agents:

| Source role | Observed implementation style | OpenMind disposition |
|---|---|---|
| `knowledge` | Local relationship/record retrieval | Reused as part of KnowledgeGraph and LocalKnowledgeAgent |
| `literature` | Local data retrieval and filtering | Reused as part of LocalKnowledgeAgent/search |
| `history` | Metadata/era filtering | Use configurable local retrieval; no separate agent duplicated |
| `comparison` | Deterministic record/metadata comparison | Included as a capability of LocalKnowledgeAgent |
| `analysis` | Literary surface heuristics and fixed templates | Only the surface-analysis subset was adapted |
| `poetics` | Dictionary lookup, including browser IndexedDB dependency | IndexedDB implementation retained source-only |
| `goi-mo` | Follow-up question templates and prompt dimensions | Adapted to ContemplativeQuestionEngine |
| `khuc-tan-thuong` | Deterministic praise templates | Not added as an autonomous agent |
| `character` | Substring searches over names/descriptions | Source-only; behavior can produce false positives |
| `fortune` | Weighted random selection | Excluded from agent reasoning |
| `translation` | Explicit mock/simulated translation behavior | Excluded; not a translation model |

OpenMind creates one new registry-compatible agent, `LocalKnowledgeAgent`. It is explicitly a **deterministic read-only retrieval/metadata agent**, not a model-based reasoning agent. Other capabilities are standalone modules, not fabricated autonomous agents.

## Components integrated into OpenMind

All new components are manifest-discovered under `library/`; no central agent list or import switch was added. Tests are stored under each component's `tests/` directory and are excluded from manifest discovery.

| Component | OpenMind path | Adapted responsibility |
|---|---|---|
| Text Preprocessor | `library/input_processing/text_preprocessor/` | Vietnamese normalization, abbreviations, stopwords, optional vocabulary segmentation/correction |
| Intent Classifier | `library/input_processing/intent_classifier/` | Configurable rule-based intent and language-signal matching |
| Entity Extractor | `library/input_processing/entity_extractor/` | Longest local name/alias matching over caller-supplied records |
| Local Text Search | `library/knowledge_systems/local_text_search/` | Exact field weights, inverted index, TF-IDF and token-overlap fallback |
| Knowledge Graph | `library/knowledge_systems/knowledge_graph/` | Relation edges, incoming/outgoing neighbors and bounded path search |
| Conversation Context Memory | `library/memory_systems/conversation_context_memory/` | Bounded ephemeral entity-reference context; no raw query/answer persistence |
| Request Response Bus | `library/core_systems/request_response_bus/` | Transport-injected message events and correlation-ID request/response |
| Response Normalizer | `library/output_processing/response_normalizer/` | Stable answer/detail/source/meta envelope without DOM dependencies |
| Evidence Tone Validator | `library/validation_and_safety/evidence_tone_validator/` | Literal-quote presence and configured tone/specificity phrase checks |
| Dataset Integrity Validator | `library/validation_and_safety/dataset_integrity_validator/` | Read-only index/detail ID, duplicate and orphan checks |
| Vietnamese Poetry Surface Analyzer | `library/specialized_ai/vietnamese_poetry_surface_analyzer/` | Written tone-mark counts and adjacent-line context heuristics |
| Contemplative Question Engine | `library/conversation_systems/contemplative_question_engine/` | Bounded question-template selection from caller-provided signals/prompts |
| Agent Pipeline Orchestrator | `library/agent_systems/agent_pipeline_orchestrator/` | Registry-injected dispatch and sequential/parallel specialist stages |
| Local Knowledge Agent | `library/agent_systems/local_knowledge_agent/` | Registry-compatible local search, graph retrieval and field comparison |

### Existing OpenMind systems reused

- `ComponentRegistry` and `AgentRegistry` replace the source's manually maintained registry/agent map.
- `CachedJsonDataHub` and `JsonContentRegistry` cover much of the source DataHub/cache and file lookup work.
- `VersionedStateStore` remains the persistence mechanism for explicit durable state; the new conversation context does not persist by itself.
- Existing `EventBus` remains the in-process pub/sub layer. `RequestResponseBus` adds an optional injected transport boundary for cross-context/request-response messaging.

### System diagnostics (`js/audit.js`)

The source `audit.js` was read and is now preserved at `sources/vietnamese-knowledge-and-retrieval/js/audit.js` for reference. It provides useful diagnostic coverage (static-file checks, DataHub/agent registry checks, corpus checks, IndexedDB checks and AI-pipeline smoke tests), but the implementation is tightly coupled to the Văn Đạo application: it imports `APP_DATA`, `STATE`, `DataHub`, `AgentRegistry` and browser-only `DictionaryDB`; it performs `fetch`/DOM operations and writes reports to `console`. It is therefore not copied into active `library/` as a generic health-monitor or autonomous agent. A future reusable diagnostic runner should accept caller-injected checks and return structured results; this source file itself is an application-specific diagnostic suite.

## Second-pass review and additional extraction

A second pass inspected the diagnostic module, full insight validator, IndexedDB dictionary adapter, offline downloader, service worker and Python data-maintenance tools.

- **DiagnosticRunner — integrated:** the reusable part of `js/audit.js` is the pattern of running independent checks, isolating failures and returning an overall report. The source implementation itself depends on application globals, fixed corpus IDs, browser fetch/DOM and console output. OpenMind now has `library/core_systems/diagnostic_runner/`, a caller-injected sequential runner with structured pass/fail/skip results, per-check duration, cancellation and optional stop-on-critical-failure. It does not perform network or filesystem operations and is not a sandbox.
- **InsightValidator — completed in existing component:** the source supports direct quotes and quotes embedded in Markdown bold text, actionable suggestions, three validation dimensions and batch checks. OpenMind already had the equivalent `EvidenceToneValidator`; the second pass adds Markdown-bold quote extraction and actionable suggestions to its failure records rather than creating a duplicate validator.
- **DictionaryDB — source-only:** IndexedDB is a browser persistence backend with destructive full-store replacement during import. It is not compatible with OpenMind's current Node.js runtime. It may become a browser-specific storage adapter later, but should not be mislabeled as a general memory/reasoning engine.
- **Offline downloader and Service Worker — source-only:** delta-manifest comparison, bounded batches, retries, cancellation, cache cleanup and offline fallback are PWA/application infrastructure. They depend on browser Cache API, Service Worker, fetch and localStorage. They are not AI inference components and do not belong in the current Node runtime.
- **Python data validation — overlap, not duplicated:** `tools/validate_data.py` checks JSON parsing, index/detail correspondence, duplicate IDs and metadata completeness. OpenMind's `DatasetIntegrityValidator` already handles parsed index/detail consistency and configurable required fields. A future extension may add a separate JSON-file parsing boundary, but importing the source script as-is would retain fixed Văn Đạo paths and data assumptions.
- **Data splitters and metadata enrichment — source-only:** `split_works.py` and `split_authors.py` write application-specific files and indexes; `enrich_metadata.py` infers tags/moods/era/nationality/style by keyword and regex. These are deterministic, domain-specific content-maintenance scripts. Their inferred labels are not verified facts, so they are not exposed as autonomous knowledge agents.
- **DialogueEngine — not duplicated:** its HTML fragments and static Identity profile are application presentation. Its reusable question-template idea is already represented by `ContemplativeQuestionEngine`; raw-text conversation persistence is intentionally not copied.

The second pass adds one new system component and improves the existing evidence validator. It does not add a model, neural inference engine, external provider adapter or additional autonomous agent.

### Components deliberately not integrated into active OpenMind

- `js/network/dictionary-db.js`: IndexedDB/browser-specific persistence. Preserved only in the source snapshot.
- `sw.js` and `js/offline.js`: PWA service-worker cache/offline behavior; not AI runtime components.
- `tools/normalize_all.py`: writes modifications to source JSON records; only preserved source-only.
- `tools/enrich_metadata.py`: keyword-based mood/tag enrichment; heuristic labels are not treated as verified knowledge.
- `tools/update_manifests.py`: writes source-specific static asset/agent manifests; OpenMind retains its separate manifest discovery/catalog builder.
- `js/ai/output-ai.js`: DOM/UI renderer; its HTML handling is not included in OpenMind.
- `identity.js`: static persona/profile configuration, not an inference engine.
- Source content corpus and binary assets: remain upstream; no large corpus import or automatic data mutation.

## Accuracy boundaries

- TF-IDF and token overlap are lexical retrieval, not embeddings or semantic vector search.
- Intent matching, alias matching and poetry analysis are deterministic heuristics.
- Bằng/Trắc counts are inferred from written tone marks. Matching line endings after removing tone marks is not a rhyme detector.
- EvidenceToneValidator checks literal quote presence in supplied text and caller-configured phrase rules; it does not establish external facts or detect every hallucination.
- ContemplativeQuestionEngine selects templates/corpus prompts; it does not independently reason about meaning.
- LocalKnowledgeAgent is a deterministic retrieval agent. The new set does not add an LLM, neural inference model or external provider API.

## Validation status

The component manifests are wired to OpenMind's existing recursive registry and generated catalog. Unit tests are added for each new component. Their final pass/fail status must be taken from the GitHub Actions run for the integration commit; this document does not pre-claim test success.

Source provenance: `20773fd140206d99466d43082165cb46a99cd0f6`.
