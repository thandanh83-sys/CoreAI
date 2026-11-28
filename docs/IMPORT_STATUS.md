# Import status

## Snapshot hiện tại

- Nguồn: 4 repository.
- Tổng số tệp trong cây nguồn tại lần kiểm kê: 1.348 (van_hien: 317; Prompt: 14; Plants-vs.-Zombies: 111; Dungeon: 906).
- Đã nhập: 57 tệp nguồn được chọn vào `sources/` (không tính catalog và tài liệu CoreAI).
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

### Dungeon — 11 tệp
- Nhóm pet: coordinator, behavior agent, interaction agent, needs, runtime, state, time, home.
- `tests/test_pet_foundation.py`.
- `behaviors/enemy_behavior.gd`, `behaviors/village_npc.gd` được giữ để phân loại riêng.

## Chưa được xác nhận

- Chưa chạy test độc lập trong CoreAI; các tệp hiện tại là bản sao nguồn.
- Chưa xác minh giấy phép; metadata GitHub của cả bốn repo không khai báo license. Không tự suy ra giấy phép sử dụng lại.
- Chưa hoàn tất rà soát secrets, network calls, dependency graph và hành vi ghi/xóa dữ liệu. Đã rà soát sơ bộ các tệp hỗ trợ van_hien được nhập; chưa phát hiện chuỗi credential rõ ràng theo các mẫu kiểm tra ban đầu, nhưng điều này không thay thế secret scan đầy đủ.
- Chưa so sánh thuật toán/API để kết luận duplicate.
- Chưa chuẩn hóa JavaScript, Python và GDScript thành một runtime/API chung.

## Phân loại tạm thời

- `NEEDS_ADAPTATION`: các agent/engine của van_hien, Prompt backend, pet agents của Dungeon.
- `EXPERIMENTAL`: Plants AI Content Studio.
- `UNCLASSIFIED`: Plants plant/zombie behaviors và Dungeon enemy/NPC behaviors.
- `DEPENDENCY_REQUIRED`: runtime support của van_hien và các phần cần framework/dữ liệu gốc.
- Chưa có module nào được tuyên bố `READY`.

## Bước kế tiếp

1. Đối chiếu từng tệp đã nhập với source SHA và ghi provenance.
2. Hoàn tất dependency map và kiểm tra secrets/network side effects.
3. Tạo môi trường kiểm thử riêng cho JavaScript, Python và Godot.
4. Chạy test gốc, sau đó mới viết adapter/API thống nhất.
