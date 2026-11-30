# Plants-vs.-Zombies Source Review

- Source repository: https://github.com/thandanh83-sys/Plants-vs.-Zombies
- Reviewed branch: `main`
- Reviewed source commit: `712f3f76094d9ad27f3947141a7eac5b6ea0a358`
- Source tree: 89 tracked files; the tree was inspected recursively.
- Destination: OpenMind functional library. Selected text/code/docs/CI snapshots are preserved under `sources/game-content-validation/`; the upstream repository remains the canonical full source. The source directory is never scanned or executed by the component registry.

## Executive result

The repository contains a developer-side AI Content Studio, a Godot tower-defense runtime, game data, assets, validation tools and export automation. The AI Content Studio is the strongest source for reusable AI-adjacent components. The game runtime also contains useful engineering patterns, but most gameplay code is coupled to Godot nodes, signals, scenes and game-specific data; it is not automatically a general AI module.

The source's 12 named specialist roles are **role descriptors**, not 12 independent AI implementations. The generation and QA calls are both made through one optional OpenAI-compatible provider adapter. OpenMind therefore imports role metadata and deterministic validation only; it does not claim to provide model inference or autonomous content generation.

## AI Content Studio: component-by-component audit

| Source subsystem | What it actually does | OpenMind decision |
|---|---|---|
| `AgentRegistry` | Validates unique role keys and routes a task capability to one role | Existing manifest-driven AgentRegistry already provides a stronger, dynamic version. Do not duplicate it. |
| 12 role definitions | Names and task capabilities for coordinator, game/Plant/Zombie/Level/skill design, balance, worldbuilding, asset briefs, QA, prompt architecture and localization | Adapted as metadata-only `game-content-role-catalog`; not registered as 12 autonomous agents. |
| `DataHub` | Reads JSON folders, uses filename stems as IDs, caches collections and returns deep copies | Adapted as `cached-json-data-hub`, with per-file signatures and root-path confinement. Complements rather than replaces JsonContentRegistry. |
| `PromptBuilder` | Separates untrusted brief/context data from system instructions and requests structured output | Not copied: Agent Contract Builder and Prompt Linter already cover the reusable prompt-boundary and output-contract concerns. |
| `GameOutputValidator` | Checks Plant, Zombie and Level schemas, ability allowlists, numeric ranges, growth-stage order, references and script-path restrictions | Adapted as deterministic `game-content-validator`. |
| QA Reviewer | Makes a second provider call to review candidate compatibility and returns approval/issues | Not imported as an AI reviewer. The source uses the same provider adapter; it is a second call, not proof of an independent model. The local QA agent validates deterministically. |
| `MemoryEngine` | Stores a bounded history of task text (truncated), agent key and outcome using a temporary-file replacement | Adapted as `bounded-task-memory`; OpenMind stores opaque task IDs and status metadata only, uses VersionedStateStore, and never stores prompts or credentials. |
| `MasterAI` | Chooses a specialist, calls the model, validates, calls QA, writes a draft and optionally installs it | Its useful validation-before-draft and explicit-install pattern is documented. Model orchestration is not activated because no inference engine/provider is being added. |
| `OpenAICompatibleProvider` | Sends chat-completions requests to a configured HTTPS endpoint | Excluded from active OpenMind. No provider SDK, endpoint, key handling or network inference call was added. |

### New active components

1. `library/knowledge_systems/cached_json_data_hub/` — local, read-only JSON collection gateway with filename IDs, cache invalidation and defensive copies.
2. `library/specialized_ai/game_content_validator/` — deterministic Plant/Zombie/Level validation and cross-reference checks.
3. `library/agent_systems/game_content_qa_agent/` — manifest-discovered QA agent that invokes the validator on caller-supplied data. It does not generate content or call a model.
4. `library/specialized_ai/game_content_role_catalog/` — metadata for the 12 source roles, explicitly marked as blueprints rather than live agents.
5. `library/memory_systems/bounded_task_memory/` — bounded task outcome metadata, backed by the existing VersionedStateStore.
6. `library/core_systems/event_bus/` — host-neutral publish/subscribe event hub adapted from GameEvents signals.
7. `library/tools_and_automation/sequence_scheduler/` — cancellable asynchronous sequence runner adapted from WaveManager run-token checks.

## Runtime systems and hidden subsystems

| Source path | Reusable idea / hidden behavior | Decision |
|---|---|---|
| `core/DataLoader.gd` | Central JSON loading, schema/reference checks, asset fallback | Overlaps CachedJsonDataHub and JsonContentRegistry; keep source-only pending a non-Godot abstraction. |
| `core/EntityFactory.gd` | Data-driven entity construction and setup contract | Candidate for a future generic factory, but current implementation instantiates Godot scripts/nodes. |
| `core/GameEvents.gd` | Signal-based event hub decouples gameplay from HUD/audio side effects | Adapted as the provider-neutral EventBus; Godot signal bindings remain source-only. |
| `core/GameManager.gd` | Global gameplay state and state-change notifications | State transition concern overlaps LifecycleStateMachine; game-specific health/win/loss remains source-only. |
| `core/GridManager.gd` | Grid occupancy, terrain/water constraints, obstacles and fog visibility | Spatial mechanics are game-specific. GridMemory in OpenMind stores explored cells, not grid collision/terrain; keep these concepts distinct. |
| `core/SaveSystem.gd` | Persistent progress, validation, recovery and migration concerns | General persistence is already covered by VersionedStateStore; do not copy a second save system. |
| `core/WaveManager.gd` | Async wave sequencing, interval/rest timing, run-token cancellation and active-run checks | Strong candidate for a generic cancellable sequence/scheduler system; deferred for a separate focused extraction and tests. |
| `core/CardManager.gd`, `core/SunManager.gd` | Resource economy and selection/production management | Game-specific rules; not general AI components. |
| `core/AudioManager.gd`, `core/UITheme.gd` | Audio fallback/synthesis, adaptive music, theme construction | Presentation/runtime concerns, not AI; source-only. |
| `core/ZenGardenManager.gd` | Time-based growth, care needs and reward state | Overlaps parts of stateful simulation/needs systems but remains game-specific; no duplicate import. |
| `behaviors/PlantBehavior.gd`, `ZombieBehavior.gd` | Rule-based targeting, status effects, armor, summoning, movement, vaulting and state updates | Gameplay behavior scripts, not autonomous AI agents. Retain as source reference; do not label them general reasoning. |
| `behaviors/ProjectileBehavior.gd`, `LawnMowerBehavior.gd`, `EffectBehavior.gd` | Collision/effect lifecycle and one-shot actions | Engine-bound gameplay implementation; source-only. |
| `scenes/Main.gd` | Scene composition, HUD, input, tutorial, overlays, safe-area layout and UI coordination | Large Godot controller; not a reusable AI system. |
| `tools/validate_project.py` | Project/data validation and CI checks | Project-specific validator; content schema rules have been extracted into the game validator. |
| `tools/rename_assets.py` | Asset maintenance | Not AI. |
| `.github/workflows/validate-and-export-web.yml` | Validate, headless import, startup and web export automation | CI workflow pattern only; not a library component. |
| `data/`, `assets/`, `scenes/`, `web/` | Game content, artwork, scene/UI and web shell | Source-only; not imported as AI logic. |

## Important boundaries

- The source runtime is Godot 4.2+ / GDScript; its node and scene behavior cannot be imported into OpenMind's Node.js runtime unchanged.
- The source AI Content Studio uses Python standard-library HTTP code for its optional provider adapter. The adapter is excluded from the active library.
- The 12 specialist entries do not contain separate reasoning implementations. Their prompts are assembled by one PromptBuilder and sent through one configured provider.
- The QA step is another call to that same provider object, followed by local schema validation; it is not an independent autonomous QA agent.
- OpenMind's new Game Content QA Agent is deterministic. It validates supplied JSON only; it cannot design or generate Plant/Zombie/Level content.
- Candidate installation remains an explicit, separately reviewed action. No source script, generated script path, remote script, or game runtime code is executed by these new components.
- The source repository metadata does not expose a license field. Confirm redistribution terms before publishing third-party assets or code outside this account.

## Existing OpenMind overlap map

- Agent routing: `library/agent_systems/registry.js` already supersedes the source's fixed Python registry.
- Prompt boundary and structured output: `library/prompt_engineering/agent_contract_builder/` and `prompt_linter/` already cover the reusable portions of PromptBuilder.
- JSON record indexing: `library/knowledge_systems/json_content_registry/` handles records with embedded stable IDs; CachedJsonDataHub handles filename-keyed collections.
- Persistent state: `library/memory_systems/versioned_state_store/` provides schema versioning, migrations and backup recovery; BoundedTaskMemory builds a narrow metadata log on top.
- Gameplay state/lifecycle: `library/core_systems/lifecycle_state_machine/` covers generic transitions; game-specific state remains in the source.
- Spatial memory: `library/memory_systems/grid_memory/` represents discovered cells; it is not a replacement for the source's terrain and occupancy manager.

## Verification scope

The new components include Node.js unit tests and are registered through their own `component.json` manifests. The selected source snapshot now includes the source README, core managers, gameplay behaviors, Main scene controller, validation/asset tools, project settings, web shell, export preset and CI workflow; binary art/audio and the full JSON game-data set remain upstream-only. GitHub Actions is the source of truth for the final test and catalog result. This review does not claim Godot gameplay tests or online-model generation tests were run by OpenMind.
