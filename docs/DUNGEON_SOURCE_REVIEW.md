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

The 126 text/code/docs/scene paths were inventoried. Detailed code review focused on reusable runtime, AI, agent, data, persistence, dialogue, validation and tool components; this inventory count does not mean every one of the 126 files was line-by-line reviewed. The remaining files include 594 PNGs, 60 EPS files, 7 OGG files, 1 MP3, 4 Illustrator files, 4 GIFs, 1 PDF and 3 project/tool metadata files. These are game art/audio/workbench assets, not reusable AI logic, and were not copied into CoreAI's active library.

## Reusable capabilities extracted

| CoreAI component | Source pattern | What was adapted |
|---|---|---|
| `utility-engine` | `pet/pet_behavior_agent.gd`, `pet/pet_needs_system.gd`, `pet/pet_time_system.gd` | Weighted utility scoring, stable candidate ranking, time-based metric decay, bounded effects and capped offline time |
| `needs-driven-utility-agent` | `pet/pet_agent_coordinator.gd`, `pet/pet_interaction_agent.gd` and the utility decision agent | Stateless agent contract over caller-provided state/config; no pet-specific IDs or Godot lifecycle |
| `local-agent-runtime` | `pet/pet_agent_coordinator.gd`, with the reusable state-store and lifecycle patterns | Connects the local utility agent, versioned state store and lifecycle state machine with explicit host-driven ticks; no hidden timer or Godot lifecycle |
| `versioned-state-store` | `core/save_system.gd` and pet autosave design | Versioned JSON envelopes, validation, temp-file writes, backup recovery and explicit migrations |
| `json-content-registry` | `core/content_registry.gd` | Sorted recursive JSON loading, stable IDs, duplicate policy, named buckets and defensive copies |
| `lifecycle-state-machine` | `core/game_manager.gd` | Explicit allowed transitions, transition events and illegal-transition rejection |
| `dialogue-rule-engine` | `behaviors/village_npc.gd`, `behaviors/portal_behavior.gd` | First/repeat dialogue selection and condition gates from flags/knowledge/context |
| `agent-contract-builder` | `tools/dungeon_content_contract.py` | Untrusted brief/context packaging, explicit JSON output schema and validation before a proposal is accepted |\n| `condition-engine` | `behaviors/portal_behavior.gd`, `behaviors/village_npc.gd`, campaign checks in `scripts/main.gd` | Shared condition evaluation for flags, knowledge IDs and typed context values, with structured failure reasons |\n| `objective-evaluator` | campaign objective tracker in `scripts/main.gd`, `data/campaign.json`, `core/campaign_manager.gd` | Required/optional objective status and progress summary; domain-specific objective types are handled through explicit resolvers |\n| `grid-memory` | `core/save_system.gd`, `data/world/minimap_config.json`, `data/world/local_area_catalog.json` | Per-map discovered-cell memory, bounded reveal radius, validation of restored cell indices and portable snapshots |

The runtime chain is `Utility Decision Engine → Needs-Driven Utility Agent → Local Agent Runtime`; the runtime connects the agent to `Versioned State Store` and `Lifecycle State Machine`. `Condition Engine` is shared by `Dialogue Rule Engine` and `Objective Evaluator`; `JSON Content Registry` supplies local configuration/knowledge records, `Grid Memory` stores spatial exploration state, and `Agent Contract Builder` protects any future generation boundary.

All active Dungeon-derived adaptations are local JavaScript/Node.js components using built-in modules only. The Prompt Linter component is a separate Python package; it is not a provider integration either. The three additions in this review pass are `condition-engine`, `objective-evaluator` and `grid-memory`.

## Provider/API audit

The relevant Dungeon AI foundation is explicitly documented as local Utility AI without cloud model calls. The GDScript and Python runtime/tool files reviewed, including `scripts/main.gd`, showed no model SDK, API key, HTTP client, WebSocket, or model-completion call. The extracted components likewise have no network/provider calls.

## Kept as source-only or excluded from the AI library

- `sources/Dungeon/` keeps selected exact original scripts, data, tests and architecture notes for traceability.
- Enemy/player combat behaviors, projectiles and combat state/status-effect code remain game-specific and are not adapted as general-purpose AI modules.
- Godot UI, scenes, rendering, input, audio, animation, dungeon grid, asset workbench and asset extraction tools remain outside the AI library.
- Game-specific lore, campaign, map and entity JSON remain source context; they are not silently promoted into CoreAI's general knowledge base.
- No full binary asset pack was mirrored into CoreAI.

## Runtime boundary

CoreAI's dynamic component registry currently executes reviewed JavaScript/ESM entrypoints. The source GDScript and Python files under `sources/Dungeon/` remain reference snapshots. Adapted JavaScript components have their own `component.json` manifests and tests; the original Godot project is never loaded or executed by CoreAI.

## Verification status

The new JavaScript components are covered by the existing GitHub Actions Node test job. The source repository's Godot runtime and full project validation are not executed inside CoreAI's CI. Passing CoreAI tests does not certify the original Dungeon game.
