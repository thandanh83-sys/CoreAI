# Import status

## Đã sao chép vào CoreAI

### van_hien
- Toàn bộ thư mục `js/ai/` ở phạm vi core, master, identity, dialogue, memory, NLP, parser, input/output, engines, validator.
- `js/ai/agents/`: index và các agent chuyên biệt.
- `data/manifests/agents-manifest.json`.

### Prompt
- `main.py`, `validator.py`, `error_rules.py`, `rules_v38.py`, `tests/test_validator.py`, `requirements.txt`.

### Plants-vs.-Zombies
- `tools/game_ai_studio.py`, test tương ứng, tài liệu AI Content Studio.
- `behaviors/PlantBehavior.gd`, `behaviors/ZombieBehavior.gd`, README behaviors. Hai behavior này đang để UNCLASSIFIED, không mặc định là AI.

### Dungeon
- Toàn bộ nhóm `pet/` liên quan coordinator, behavior agent, interaction agent, needs, runtime, state, time và home.
- `tests/test_pet_foundation.py`.

## Chưa làm
- Chưa chuyển toàn bộ 1.348 tệp của bốn repository. Chỉ chuyển nhóm ứng viên AI/agent/prompt và các tệp cần thiết để hiểu ngữ cảnh.
- Chưa chạy test trong môi trường CoreAI.
- Chưa xác minh giấy phép của từng tệp; metadata repo hiện không công bố license.
- Chưa kiểm tra đầy đủ secrets, network behavior, dependency graph hoặc duplicate.
- Chưa chuẩn hóa code qua các ngôn ngữ JavaScript, Python và GDScript.

## Bước tiếp theo
1. Hoàn thiện quét module ứng viên còn sót và các file phụ thuộc.
2. Đọc source từng module, tạo dependency map và phân loại chính xác.
3. Thiết lập môi trường test riêng theo ngôn ngữ/runtime.
4. Chỉ sau đó mới xây adapter và API thống nhất.
