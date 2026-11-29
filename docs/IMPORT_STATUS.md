# Import status

## Snapshot hiện tại

- Nguồn: 4 repository.
- Tổng số tệp trong cây nguồn ở đợt kiểm kê lịch sử: 1.348 (van_hien: 317; Prompt: 14; Plants-vs.-Zombies: 111; Dungeon: 906). Riêng Dungeon đã được kiểm tra lại tại commit `1beb94974b45d628707259a0e5c1901765f3d729`: Git tree hiện có 800 tệp.
- Đã nhập: 68 tệp nguồn được chọn vào `sources/` (không tính catalog và tài liệu CoreAI).
- Phạm vi nhập: ứng viên AI/agent/prompt và các tệp phụ thuộc/ngữ cảnh trực tiếp; không sao chép toàn bộ tài nguyên game hoặc dữ liệu nội dung không liên quan.

## Đã nhập theo nguồn

### van_hien — 34 tệp
- Entry point `js/ai.js`, MasterAI, core/cache, agent registry và 11 agent chuyên biệt.
- Engines: contemplative, literary, dialogue, memory, identity, input/output, smart parser, math utilities.
- NLP: entity extractor, intent definitions, language signals, NLP tools; insight validator.
- Hỗ trợ: `js/config.js`, `js/utils.js`, `js/network/data-hub.js`, agent manifest và README nguồn.

### Prompt — 6 tệp
- `main.py`, `validator.py`, `error_rules.py`, `rules_v38.py`, `requirements.txt`, `tests/test_validator.py`.

### Plants-vs.-Zombies — 6 tệp
- `tools/game_ai_studio.py`, test tương ứng, tài liệu AI Content Studio.
- `behaviors/PlantBehavior.gd`, `behaviors/ZombieBehavior.gd`, README behaviors.
- Hai behavior gameplay được giữ trạng thái UNCLASSIFIED cho tới khi audit logic.

### Dungeon — 22 tệp nguồn tham khảo được chọn
- Nhóm pet: coordinator, behavior agent, interaction agent, needs, runtime, state, time, home, test và config.
- Core nền: `content_registry.gd`, `save_system.gd`, `game_manager.gd`, `campaign_manager.gd`.
- Behavior tham khảo: `enemy_behavior.gd`, `village_npc.gd`, `portal_behavior.gd`.
- Công cụ hợp đồng: `tools/dungeon_content_contract.py`.
- Tài liệu kiến trúc và bản ghi kiểm tra nguồn.
- Các tệp gốc vẫn là source snapshot; mã tái sử dụng được viết lại thành module JavaScript trong `library/`.

## Chưa được xác nhận

- Các module JavaScript mới từ Dungeon được kiểm tra qua Node test job của GitHub Actions; test Godot gốc và toàn bộ game runtime không chạy trong CI CoreAI.
- Chưa xác minh giấy phép; metadata GitHub của cả bốn repo không khai báo license. Không tự suy ra giấy phép sử dụng lại.
- Chưa hoàn tất rà soát secrets, network calls, dependency graph và hành vi ghi/xóa dữ liệu. Đã rà soát sơ bộ các tệp hỗ trợ van_hien được nhập; chưa phát hiện chuỗi credential rõ ràng theo các mẫu kiểm tra ban đầu, nhưng điều này không thay thế secret scan đầy đủ.
- Chưa so sánh thuật toán/API để kết luận duplicate.
- Runtime Node.js hiện thực thi module JavaScript/ESM; Prompt Linter Python được catalog metadata-only và GDScript chỉ giữ làm tham khảo.

## Phân loại tạm thời

- `ADAPTED_PROVIDER_INDEPENDENT`: utility engine/agent, local agent runtime, versioned state store, JSON content registry, lifecycle state machine, dialogue rule engine và agent contract builder từ Dungeon; Prompt Linter deterministic layer.
- `EXPERIMENTAL`: Plants AI Content Studio.
- `UNCLASSIFIED`: Plants plant/zombie behaviors và Dungeon enemy/NPC behaviors.
- `DEPENDENCY_REQUIRED`: runtime support của van_hien và các phần cần framework/dữ liệu gốc.
- Chưa có module nào được tuyên bố `READY`.

## Bước kế tiếp

1. Đối chiếu từng tệp đã nhập với source SHA và ghi provenance.
2. Hoàn tất dependency map và kiểm tra secrets/network side effects.
3. Hoàn tất kiểm thử các module mới và adapter runtime Python/GDScript nếu cần thực thi native.
4. Chỉ triển khai các adapter native sau khi interface, quyền sử dụng và dependency được xác nhận.


## Plants-vs.-Zombies (reviewed source commit `712f3f76094d9ad27f3947141a7eac5b6ea0a358`)

- Recursively reviewed 89 tracked files across AI Content Studio, Godot runtime, game data, assets, docs and CI.
- Adapted: CachedJsonDataHub, GameContentValidator, GameContentQAAgent, GameContentRoleCatalog, BoundedTaskMemory, EventBus and SequenceScheduler.
- Existing overlap reused: AgentRegistry, Agent Contract Builder, Prompt Linter, JsonContentRegistry and VersionedStateStore.
- Excluded: OpenAI-compatible HTTP provider, model-based generation/review, Godot scenes/gameplay scripts and art/audio assets.
- Selected text/code/docs/CI source snapshots are preserved; binary art/audio and the full JSON game-data set remain upstream-only.
- Full audit: `docs/PLANTS_VS_ZOMBIES_SOURCE_REVIEW.md`.
