# CoreAI Library

Thư viện phân loại theo nhiệm vụ kỹ thuật, hỗ trợ component theo manifest và nhiều runtime.

## Manifest-driven registry

Mỗi thành phần mới được đặt trong nhóm chức năng phù hợp và tự mô tả bằng `component.json`. Registry quét đệ quy `library/`, chỉ nạp manifest có `enabled: true`.

- Generic registry: `core_systems/component_registry.js`
- Agent facade: `agent_systems/registry.js`
- Schema: `component.schema.json`
- Hướng dẫn: `../docs/ADDING_COMPONENTS.md`

Không cần sửa danh sách import/agent trung tâm để thêm component. Agent phải có `agentInfo.key`, `agentInfo.capabilities` trỏ đến method thực và manifest `agent_key` khớp key.

## Components adapted from van_hien

- `input_processing/text_preprocessor/`: Vietnamese normalization, abbreviation expansion, stopword handling and optional vocabulary correction.
- `input_processing/intent_classifier/`: configurable rule-based intent/language signal matching.
- `input_processing/entity_extractor/`: longest local name and alias matching.
- `knowledge_systems/local_text_search/`: exact field weighting, inverted index and TF-IDF; no embeddings.
- `knowledge_systems/knowledge_graph/`: local entity/relation graph and bounded traversal.
- `memory_systems/conversation_context_memory/`: ephemeral entity/intent context; no raw query/answer persistence.
- `memory_systems/experience_archive/`: bounded, scope-filtered execution metadata, step traces and evaluation labels; rejects raw input/output content and free-form errors.
- `core_systems/request_response_bus/`: transport-injected event and correlation-ID request/response layer, complementary to Event Bus.
- `core_systems/diagnostic_runner/`: caller-injected sequential health checks with structured reports, cancellation and critical-check handling.
- `output_processing/response_normalizer/`: plain result envelope normalization without DOM.
- `validation_and_safety/evidence_tone_validator/`: configured literal quote/tone/specificity checks with Markdown quote extraction and actionable suggestions; not a general hallucination detector.
- `validation_and_safety/dataset_integrity_validator/`: read-only index/detail consistency checks.
- `specialized_ai/vietnamese_poetry_surface_analyzer/`: written tone-mark and line-context heuristics, not semantic or rhyme analysis.
- `conversation_systems/contemplative_question_engine/`: bounded prompt/template question selection.
- `agent_systems/agent_pipeline_orchestrator/`: registry-injected sequential/parallel dispatch; no hardcoded agent list.
- `agent_systems/local_knowledge_agent/`: read-only deterministic search, graph retrieval and metadata comparison.
- `agent_systems/task_playbook_planner/`: selects reviewed playbooks by explicit intent/capability, validates the DAG and returns a plan without executing it.
- `agent_systems/host_agent/`: composes reviewed playbook selection, host-injected handlers, mandatory read/write policies and bounded DAG execution; write actions require trusted approval. Optional ScopeRouter/SafetyInvariantChecker preflight and AuditLogger append decisions before execution; optional ExperienceArchive records scoped run metadata without raw input/output content.
- `validation_and_safety/platform_request_validator/`: validates the shared cross-platform request envelope and binds its declared actor to an externally authenticated principal.

## Existing provider-independent components

- Prompt Linter Core and Agent Contract Builder.
- Utility Decision Engine, Metric State Assessment Engine and Needs-Driven Utility Agent.
- Local Agent Runtime, Versioned State Store, Bounded Task Memory, Experience Archive, Unified Memory, JSON Content Registry and Cached JSON Data Hub.
- Lifecycle State Machine, Condition Engine, Objective Evaluator, Spatial Grid Memory and Dialogue Rule Engine.
- Event Bus, Game Content Validator, Game Content QA Agent, Game Content Role Catalog and Sequence Scheduler.

## Evolution proposal components

- `evolution/skill_forge/`: mines repeated ordered capability sequences from completed, evaluator-approved ExperienceArchive records; emits non-executable proposals only and never writes to the active registry.

## Memory foundations

- `memory_systems/unified_memory/`: scoped, source-backed fact ledger with append-only assertion/retraction/supersession events; exact-field queries and KnowledgeGraph projection, not vector search or model learning.

## Governance components

- `governance/scope_router/`: default-deny scope, principal, intent and capability rules; principal authentication remains external.
- `governance/safety_invariant_checker/`: fail-closed action metadata preflight for denied capabilities, payload bounds, write approval and network hostname allowlists; not a sandbox/firewall.
- `governance/audit_logger/`: append-only local metadata journal with a SHA-256 hash chain; not a digital signature or tamper-proof remote ledger.

## Adapter and evolution foundations

- `adapters/external_agent_adapter/`: read-only envelope adapter with injected transport and authorization; no direct networking or credentials.
- `evolution/evolution_engine/`: compares benchmark reports from a host-injected runner and flags regressions; it cannot generate code, write to Git or merge.
- `evolution/skill_forge/`: mines repeated evaluated capability sequences into non-executable human-review proposals.

## Godot-native helper catalog

The proposed Godot 4.2+ / GDScript helper inventory is documented in `../CATALOG/gdscript-support-modules.json`. It is a separate native runtime track, not a JavaScript component package. Its implementation plan and reuse policy are documented in `../docs/GDSCRIPT_MODULE_ARCHITECTURE.md`. Do not enable GDScript entries in the Node.js component registry.

## Runtime and safety boundaries

- Node.js currently imports local JavaScript/ESM. Python bridges must be explicitly reviewed and invoked; GDScript and browser-only modules remain reference-only unless a native runtime is deliberately added.
- No concrete model-provider network adapter is enabled. ExternalAgentAdapter is a read-only protocol boundary with a host-injected transport, not a live provider or agent connection.
- `sources/` is not scanned/executed by component registry.
- `PlatformRequestValidator` does not provide authentication; the API/platform adapter must supply a trusted principal.
- `TaskPlaybookPlanner` only selects curated plans; it is not an LLM planner or execution engine.
- LocalTextSearch uses lexical retrieval (exact fields, inverted index, TF-IDF/token overlap), not vector embeddings.
- Intent matching, poetry surface analysis and question templates are deterministic; they are not model-based autonomous reasoning.
- ConversationContextMemory stores only entity IDs/intent/timestamps in a bounded RAM window.
- Discovered does not mean READY; check component tests and the latest CI result.

## Commands

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```


## Shared internal helpers

- `shared/runtime_types.js` provides the common `isRecord` and `isFiniteNumber` predicates used by reasoning components.
- `shared/` contains implementation utilities, not registered runtime components; it has no `component.json` and is not counted as an active component or agent.
- Add a shared helper only when behavior is identical and its contract can remain provider-independent. Keep domain-specific validation inside the owning component.
