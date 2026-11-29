# CoreAI Library

Thư viện phân loại theo nhiệm vụ kỹ thuật, hỗ trợ nhiều loại component và runtime.

## Thành phần local-only đã tách từ Dungeon

- `reasoning_and_decision/utility_engine/`: utility scoring, ranking, bounded metric decay và time cap.
- `reasoning_and_decision/state_assessment_engine/`: đánh giá trạng thái từ nhiều chỉ số có trọng số và các dải ngưỡng cấu hình được.
- `agent_systems/needs_driven_utility_agent/`: agent quyết định cục bộ theo mục tiêu/state/config.
- `core_systems/local_agent_runtime/`: kết nối agent, persistence và lifecycle qua tick do host điều khiển.
- `memory_systems/versioned_state_store/`: lưu state có schema version, temp write, backup recovery và migration.
- `knowledge_systems/json_content_registry/`: nạp JSON theo thư mục, stable IDs, duplicate policy, search và defensive copies.
- `core_systems/lifecycle_state_machine/`: state graph cho lifecycle task/agent.
- `conversation_systems/dialogue_rule_engine/`: chọn dialogue theo flags/knowledge/context và đánh giá gate.
- `prompt_engineering/agent_contract_builder/`: dựng message contract và kiểm tra JSON output trước khi chấp nhận.

## Manifest-driven registry

Mỗi thành phần mới được đặt trong nhóm chức năng phù hợp và tự mô tả bằng `component.json`. Registry quét đệ quy `library/`, chỉ nạp manifest có `enabled: true`.

- Generic registry: `core_systems/component_registry.js`
- Agent facade: `agent_systems/registry.js`
- Schema: `component.schema.json`
- Mẫu: `templates/agent/` và `templates/module/`
- Hướng dẫn: `../docs/ADDING_COMPONENTS.md`

Các loại thường dùng: `agent`, `system`, `module`, `tool`, `model`, `provider`, `prompt`, `adapter`.

## Nguyên tắc

- Chỉ `component.json` là hợp đồng đăng ký; không sửa danh sách import trung tâm.
- Agent phải có `agentInfo.key`, `agentInfo.capabilities` và method tương ứng.
- Runtime Node.js hiện chỉ thực thi JavaScript/ESM. Component Python và GDScript được phát hiện dưới dạng metadata/reference, chưa được Node registry thực thi.
- Không tự cài dependencies; khai báo rồi review/cài riêng.
- Không đưa API model bên thứ ba vào lõi suy luận.
- `sources/` là bản tham khảo, không được registry quét hoặc thực thi.
- Được phát hiện không có nghĩa là READY.

## Lệnh

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```

## Components adapted from Plants-vs.-Zombies

- `knowledge_systems/cached_json_data_hub/`: filename-keyed local JSON collections with per-file cache signatures.
- `specialized_ai/game_content_validator/`: deterministic Plant/Zombie/Level data validation.
- `agent_systems/game_content_qa_agent/`: manifest-discovered validation agent; no model inference.
- `specialized_ai/game_content_role_catalog/`: 12 metadata-only role blueprints, not autonomous agents.
- `memory_systems/bounded_task_memory/`: bounded task outcome metadata built on VersionedStateStore.
- `core_systems/event_bus/`: provider-neutral publish/subscribe event hub adapted from Godot signals.
- `tools_and_automation/sequence_scheduler/`: cancellable ordered async sequence runner adapted from WaveManager run-token logic.
