# Dungeon source review and extraction

Reviewed repository: [thandanh83-sys/Dungeon](https://github.com/thandanh83-sys/Dungeon)  
Reviewed branch: `main`  
Reviewed commit: `1beb94974b45d628707259a0e5c1901765f3d729`

## Repository inventory

The reviewed Git tree contains **800 files**:

| Group | Count |
|---|---:|
| Markdown documentation | 32 |
| JSON data/configuration | 40 |
| GDScript source | 39 |
| Python source/tools/tests | 10 |
| YAML workflow | 1 |
| Godot scene files | 4 |
| **Text/code/docs/scene candidate files identified in the tree** | **126** |
| Remaining files | 674 |

The 126 text/code/docs/scene paths were inventoried. Detailed code review focused on reusable runtime, AI, agent, data, persistence, dialogue, validation and tool components; this inventory count does not mean every one of the 126 files was line-by-line reviewed. The remaining files include 594 PNGs, 60 EPS files, 7 OGG files, 1 MP3, 4 Illustrator files, 4 GIFs, 1 PDF and 3 project/tool metadata files. These are game art/audio/workbench assets, not reusable AI logic, and were not copied into OpenMind's active library.

## Reusable capabilities extracted

| OpenMind component | Source pattern | What was adapted |
|---|---|---|
| `utility-engine` | `pet/pet_behavior_agent.gd`, `pet/pet_needs_system.gd`, `pet/pet_time_system.gd` | Weighted utility scoring, stable candidate ranking, time-based metric decay, bounded effects and capped offline time |
| `state-assessment-engine` | `pet/pet_state.gd` | Weighted metric normalization and configurable threshold bands derived from the source's five-need mood classification; exposed through the needs-driven agent and runtime snapshot |
| `needs-driven-utility-agent` | `pet/pet_agent_coordinator.gd`, `pet/pet_interaction_agent.gd` and the utility decision agent | Stateless agent contract over caller-provided state/config; no pet-specific IDs or Godot lifecycle |
| `local-agent-runtime` | `pet/pet_agent_coordinator.gd`, with the reusable state-store and lifecycle patterns | Connects the local utility agent, versioned state store and lifecycle state machine with explicit host-driven ticks; no hidden timer or Godot lifecycle |
| `versioned-state-store` | `core/save_system.gd` and pet autosave design | Versioned JSON envelopes, validation, temp-file writes, backup recovery and explicit migrations |
| `json-content-registry` | `core/content_registry.gd` | Sorted recursive JSON loading, stable IDs, duplicate policy, named buckets and defensive copies |
| `lifecycle-state-machine` | `core/game_manager.gd` | Explicit allowed transitions, transition events and illegal-transition rejection |
| `dialogue-rule-engine` | `behaviors/village_npc.gd`, `behaviors/portal_behavior.gd` | First/repeat dialogue selection and condition gates from flags/knowledge/context |
| `agent-contract-builder` | `tools/dungeon_content_contract.py` | Untrusted brief/context packaging, explicit JSON output schema and validation before a proposal is accepted |
| `condition-engine` | `behaviors/portal_behavior.gd`, `behaviors/village_npc.gd`, campaign checks in `scripts/main.gd` | Shared condition evaluation for flags, knowledge IDs and typed context values, with structured failure reasons |
| `objective-evaluator` | campaign objective tracker in `scripts/main.gd`, `data/campaign.json`, `core/campaign_manager.gd` | Required/optional objective status and progress summary; domain-specific objective types are handled through explicit resolvers |
| `grid-memory` | `core/save_system.gd`, `data/world/minimap_config.json`, `data/world/local_area_catalog.json` | Per-map discovered-cell memory, bounded reveal radius, validation of restored cell indices and portable snapshots |

The runtime chain is `Utility Decision Engine → Needs-Driven Utility Agent → Local Agent Runtime`; the runtime connects the agent to `Versioned State Store` and `Lifecycle State Machine`. `Condition Engine` is shared by `Dialogue Rule Engine` and `Objective Evaluator`; `JSON Content Registry` supplies local configuration/knowledge records, `Grid Memory` stores spatial exploration state, and `Agent Contract Builder` protects any future generation boundary.

All active Dungeon-derived adaptations are local JavaScript/Node.js components using built-in modules only. The Prompt Linter component is a separate Python package; it is not a provider integration either. The three additions in this review pass are `condition-engine`, `objective-evaluator` and `grid-memory`.

## Provider/API audit

The relevant Dungeon AI foundation is explicitly documented as local Utility AI without cloud model calls. The GDScript and Python runtime/tool files reviewed, including `scripts/main.gd`, showed no model SDK, API key, HTTP client, WebSocket, or model-completion call. The extracted components likewise have no network/provider calls.

## Kept as source-only or excluded from the AI library

- `sources/simulation-agent-behavior/` keeps selected exact original scripts, data, tests and architecture notes for traceability.
- Enemy/player combat behaviors, projectiles and combat state/status-effect code remain game-specific and are not adapted as general-purpose AI modules.
- Godot UI, scenes, rendering, input, audio, animation, dungeon grid, asset workbench and asset extraction tools remain outside the AI library.
- Game-specific lore, campaign, map and entity JSON remain source context; they are not silently promoted into OpenMind's general knowledge base.
- No full binary asset pack was mirrored into OpenMind.

## Các phần đã rà soát nhưng giữ ở nguồn tham khảo

| Nguồn | Phân loại | Lý do chưa đưa vào library |
|---|---|---|
| `behaviors/enemy_behavior.gd` | `REFERENCE_ONLY_GAME_COMBAT_AI` | Có FSM cục bộ (IDLE/CHASE/TELEGRAPH/ATTACK/HURT/DYING) và profile địch, nhưng gắn với Godot physics, player node, projectile, sát thương, status effect và animation. Đây là AI chiến đấu của game, không phải agent tổng quát; giữ nguyên làm nguồn tham khảo. |
| `core/element_system.gd` | `REFERENCE_ONLY_DOMAIN_RULES` | Bảng tương khắc và hệ số sát thương chỉ có nghĩa trong luật chiến đấu của game. |
| `scripts/main.gd`, `core/campaign_manager.gd` | `PARTIALLY_EXTRACTED` | Bộ kiểm tra mục tiêu đã được khái quát thành Objective Evaluator; phần còn lại chủ yếu là HUD, scene, input và điều phối gameplay. |
| `behaviors/minimap_widget.gd`, `core/save_system.gd` | `PARTIALLY_EXTRACTED` | Logic discovered-cell đã tách thành Grid Memory; phần vẽ minimap, autosave theo frame và tích hợp UI vẫn thuộc game. |
| `tools/validate_project.py` | `REFERENCE_ONLY_DOMAIN_VALIDATOR` | Bộ kiểm tra 1.357 dòng xác thực schema riêng của campaign/entity/lore/map, sprite atlas và tọa độ Godot. Giữ lại để tham khảo; chưa coi nó là validator tổng quát. |
| `tools/audit_assets.py`, các asset workbench/extraction tools | `REFERENCE_ONLY_GAME_TOOLING` | Công cụ kiểm kê, xem trước và cắt tài nguyên game; không phải logic AI. |
| `core/dungeon_grid.gd`, `core/entity_factory.gd`, `core/entity_visual_factory.gd`, `core/audio_manager.gd`, `core/input_manager.gd`, `core/effect_manager.gd`, `core/scene_transition.gd`, `core/asset_catalog.gd`, `core/depth_sort.gd`, `pet/pet_home.gd` | `REFERENCE_ONLY_GODOT_RUNTIME` | Phụ thuộc scene tree, rendering, texture/audio loaders, input map, collision hoặc UI của Godot. |
| `pet/pet_runtime.gd` | `REFERENCE_ONLY_FACADE` | Là facade gắn vào Godot scene; Local Agent Runtime của OpenMind đã thay thế phần điều phối bằng API độc lập. |

**Kết luận về AI/agent:** Pet Utility AI là agent độc lập rõ ràng nhất có thể tổng quát hóa an toàn từ nguồn này. EnemyBehavior cũng có AI xác định, nhưng vẫn là combat controller đặc thù game; không nhập các hành vi tấn công/projectile vào OpenMind.

## Runtime boundary

OpenMind's dynamic component registry currently executes reviewed JavaScript/ESM entrypoints. The source GDScript and Python files under `sources/simulation-agent-behavior/` remain reference snapshots. Adapted JavaScript components have their own `component.json` manifests and tests; the original Godot project is never loaded or executed by OpenMind.

## Verification status

The new JavaScript components are covered by the existing GitHub Actions Node test job. The source repository's Godot runtime and full project validation are not executed inside OpenMind's CI. Passing OpenMind tests does not certify the original Dungeon game.


## Follow-up extraction: derived state assessment

The current pet foundation already maps its state, needs, interactions, time progression, orchestration and persistence into the utility engine, needs-driven agent, local runtime and versioned store. A focused re-review identified one remaining reusable deterministic behavior in `PetState.get_mood()`: it averages five bounded needs and maps the result to a categorical label. This is now generalized as `state-assessment-engine`, which supports weighted metrics, configurable ranges, higher/lower-is-better directions and threshold bands. The needs-driven agent exposes it as an optional `assess-state` capability, and Local Agent Runtime includes the assessment in snapshots when `stateAssessment` is configured.

This is a deterministic state classifier, not a language model or autonomous reasoning model. Pet UI rendering, Godot scene lifecycle and the source's frame-based autosave loop remain outside the reusable AI library. OpenMind retains host-driven ticks and explicit persistence rather than importing Godot's `_process()` loop.

## Second-pass review — 2026-11-29

The source tree was rechecked at the current `main` commit (`1beb94974b45d628707259a0e5c1901765f3d729`). The recursive inventory contains 800 entries, including 39 GDScript files and 126 text/code/documentation/scene candidates. This pass compared the pet subsystem, state/needs/time logic, interactions, coordinator, persistence, content registry, lifecycle, dialogue/portal conditions, campaign objectives, minimap discovery, and the existing OpenMind adapters.

### Extraction decision

No additional standalone AI agent or system was added in this pass. The reusable behavior from the pet subsystem is already represented by `utility-engine`, `state-assessment-engine`, `needs-driven-utility-agent`, `local-agent-runtime`, `versioned-state-store`, and `lifecycle-state-machine`. The remaining coordinator and facade logic is application orchestration; the UI, map rendering, asset pipeline, and Godot scene/physics code require the original engine and should not be enabled in the Node.js component registry.

The source's save routine is not a better replacement for OpenMind's Versioned State Store: the latter already has schema validation, migrations, temporary writes, backup recovery, and a defined load-recovery order. The source's content registry, dialogue gates, campaign checks, and spatial discovery patterns are also already represented by existing components. Re-importing these as new modules would create overlapping implementations rather than add capability.

### Correctness fix from source parity review

A valid configured interaction in the source returns success even when the affected need is already at its upper/lower bound; the interaction timestamp is still updated. OpenMind previously returned `applied: false` whenever the effect produced no changed metric. This incorrectly conflated “valid action accepted” with “numeric state changed”. The Needs-Driven Utility Agent now returns `applied: true` for any configured action, while retaining an empty `changed` list when clamping means no metric value changed. A regression test covers this boundary case.

### Retention and exclusions

- Keep the 22-file Dungeon source snapshot as a traceable, selected reference set; it is not a full mirror of the 800-entry source tree.
- Do not copy binary art/audio, bulk game data, or application-specific scene/UI code into the active AI library.
- Keep engine-bound or game-specific behaviors in source/reference form until a separate, concrete cross-domain contract justifies adaptation.
- No component was disabled or deleted: the second pass found no duplicate active component that should be removed, and no evidence that a current module is unused.

### Verification

The source behavior and OpenMind adapter were inspected directly. The regression test was added to the OpenMind Node test suite. GitHub Actions result must be checked against the final commit before marking the change as passing.
