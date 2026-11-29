# Dungeon source snapshot

Source repository: https://github.com/thandanh83-sys/Dungeon  
Branch: main  
Source commit reviewed: `1beb94974b45d628707259a0e5c1901765f3d729`

This folder is a selected source snapshot for architecture study. It is not a complete clone of the 800-file game repository and it is never loaded by CoreAI's runtime registry.

Additional exact originals preserved alongside the existing pet/behavior snapshot:

- `core/content_registry.gd`
- `core/save_system.gd`
- `core/game_manager.gd`
- `core/campaign_manager.gd`
- `behaviors/portal_behavior.gd`
- `tools/dungeon_content_contract.py`
- `data/pet/pet_config.json`
- `docs/ARCHITECTURE.md`
- `docs/PET_GAME_ARCHITECTURE.md`
- `README.md`

See `docs/DUNGEON_SOURCE_REVIEW.md` in the CoreAI repository for the full inventory, extraction decisions and provider/API audit.

Game art/audio binaries, the large game UI, main scene script and combat runtime are not copied into the active CoreAI library.
