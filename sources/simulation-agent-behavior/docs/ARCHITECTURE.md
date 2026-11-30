# Architecture — Tàng Văn Ký

## Runtime contract

- Engine: Godot 4.2.2 (CI validation target; project feature compatibility is Godot 4.2).
- Runtime: GDScript, JSON, no network dependency.
- Viewport: 1280 × 720, 2D top-down.
- PC, mobile and gamepad input share InputMap action names; gamepad Start and keyboard Escape request pause. D-pad/left stick navigate focused UI controls and A activates the focused control. The right stick scrolls long dialogue/codex text while a modal is open; Page Up/Page Down provide the keyboard equivalent. The current player-control map does not assign the right stick to aiming.

## Autoloads

| Autoload | Responsibility |
|---|---|
| ContentRegistry | Entities, levels, lore, campaign and van_hien data |
| SaveSystem | Versioned progress, quest flags, currency and codex |
| GameManager | Game states, health, XP, level and currency signals |
| AudioManager | Existing OGG/MP3 playback |
| InputManager | Keyboard bindings and shared action map |
| ElementSystem | Advantage/weakness multipliers from JSON |
| EffectManager | Loads numbered slash effect frames and caches them |
| CampaignManager | Chapter lookup and progression metadata |
| SceneTransition | Persistent loading overlay and fade transition for campaign entry and scene reloads |

## Entity and visual factory boundary

- EntityFactory creates player and enemy CharacterBody2D instances, then delegates behavior setup.
- EntityVisualFactory builds AnimatedSprite2D frames from the visual records and their optional tier-specific animation tables.
- Behavior scripts depend only on EntityVisualFactory for sprite construction. EntityFactory may preload those behaviors for spawning without creating a circular preload dependency.
- Keep sprite-sheet parsing and entity spawning separate when adding new entity types or visuals.

## Player contract

PlayerBehavior consumes the movement, primary-action, evade, interaction and skill inputs exposed by the current HUD. InputManager normalizes keyboard, gamepad and touch bindings; Main handles pause, focus navigation and context-sensitive dialogue scrolling so the available control methods share the same UI flow.

- A directional Area2D hitbox detects enemy bodies on collision layer 2.
- The saved player entity ID selects the player JSON record; `player` and `player_female` share combat contracts while using separate visual definitions.
- Player/enemy CharacterBody2D nodes collide with layer-4 StaticBody2D world boundaries and major obstacles in all three maps.
- The active attack window is configured in player JSON (currently 0.15 seconds).
- Damage carries element metadata; ElementSystem reads the matchup table from van_hien_data.json.
- receive_damage applies invulnerability frames before GameManager changes health.
- Dash is available from level 2 and grants a short evade window.

## Enemy contract

EnemyBehavior is a reusable state machine:

| State | Behavior |
|---|---|
| IDLE | Wait outside detection range or between attacks |
| CHASE | Move toward the player (melee_chaser) |
| TELEGRAPH | Stop and blink to signal an incoming attack |
| ATTACK | Apply melee damage or launch a moving projectile after the telegraph |
| HURT | Apply short knockback and hurt visual |
| DYING | Emit rewards, play death animation, then free the node |

Supported AI profiles:
- melee_chaser: pursues the player before a close-range attack.
- stationary_spitter: holds position, signals an attack and launches an Area2D projectile that can be evaded.
- Boss phases are data-driven: health thresholds scale movement, damage, cooldown, telegraph timing and projectile speed.
- stationary_guard: stationary movement rule for future trap/guardian variations.

Ranged plants and the final guardian use the shared projectile behavior. Boss phase values live in entity JSON; no enemy-name-specific core branch is needed.

## Campaign and save schema

- campaign.json defines exactly three chapters, their level IDs, story and next-level links.
- Each level defines environment, spawn point, enemy spawns, NPCs, portal requirements and lore pickups. The HUD objective tracker reads chapter objective records and resolves talk/lore/defeat_all/defeat/story completion from quest flags, collected lore, remaining enemies and level-complete state.
- SaveSystem v8 stores level, experience, maximum health, unlocked lore, quest flags, current level ID, currency, selected player appearance, campaign completion, completed chapters and explored minimap cells grouped by map ID. Older saves are migrated by preserving fields that match the current schema and supplying defaults for missing or incompatible values.
- Saves are written to a temporary file first. A valid primary save is copied to `dungeon_save.bak` before replacement; when the primary file is missing or invalid, loading attempts recovery from the backup and then a valid leftover temporary file.
- Save data contains IDs and player progress, not copies of all content JSON.

## Philosophy and worldbuilding

van_hien_data.json distinguishes:
- Văn: literature, language and cultural memory.
- Nho: Confucian learning and cultivation.
- Đạo: Daoist thought; the game content notes the distinction between Daojia and Daojiao.
- Phật: Buddhist thought.
- Tiên: fictional cultivation worldbuilding only.

Historical traditions are not presented as spell systems. The cultivation realm names are game progression, not claims about historical doctrine.

## Current map presentation

Village, forest and laboratory maps are loaded from JSON. Their ground/path layers and most collision layout still use procedural drawing, while verified environment crops and animated strips are rendered from map data. Player/enemy/NPC sheets and selected workshop/laboratory props are used at runtime. A Godot 4.2-compatible TileMap has not yet replaced the procedural floor/path system because the remaining tile atlas cells and collision shapes still require a complete coordinate audit.

## Known limits

Tàng Văn Ký is a playable three-map prototype, not a release-ready game. Current gaps include complete TileMap-based floor/wall collision, final artwork for placeholder spirit entities, a separate story identity for the female appearance variant, a complete item inventory/equipment/shop/craft economy, geographic world-map data, dialogue choices and manual device testing. The runtime currently provides settings, paginated codex, campaign route, character-appearance selection, touch controls and gamepad movement/actions; it does not provide player aiming, ranged fire, weapon switching or reloading. Physical-controller, desktop and mobile playthroughs remain required.
