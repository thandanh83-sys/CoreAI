# CoreAI Library

Thư viện phân loại theo nhiệm vụ kỹ thuật, hỗ trợ nhiều ngôn ngữ và loại thành phần.

## Manifest-driven registry

Mỗi thành phần mới được đặt trong nhóm chức năng phù hợp và tự mô tả bằng `component.json`. Registry quét đệ quy `library/`, chỉ nạp manifest có `enabled: true`.

- Generic registry: `core_systems/component_registry.js`
- Agent facade: `agent_systems/registry.js`
- Schema: `component.schema.json`
- Mẫu: `templates/agent/` và `templates/module/`
- Hướng dẫn: `../docs/ADDING_COMPONENTS.md`

Các loại thường dùng: `agent`, `system`, `module`, `tool`, `model`, `provider`, `prompt`, `adapter`. Có thể thêm type mới mà không sửa registry.

## Thành phần

- `prompt_engineering/prompt_linter/`: bộ công cụ Python độc lập cho phân loại prompt, rubric, error taxonomy, validation, scoring và chuẩn bị chỉ dẫn đánh giá.
- `agent_systems/network_policy_agent/`: agent JavaScript phân tích profile mạng ở chế độ read-only.

## Nguyên tắc

- Chỉ `component.json` là hợp đồng đăng ký; không sửa danh sách import trung tâm.
- Agent phải có `agentInfo.key`, `agentInfo.capabilities` và method tương ứng.
- Hệ thống/module có thể có entrypoint chạy được hoặc chỉ có metadata.
- Runtime Node.js hiện chỉ thực thi JavaScript/ESM. Component Python được phát hiện dưới dạng metadata, chưa được Node registry thực thi.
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

Lệnh catalog sinh `CATALOG/discovered-components.json`, `CATALOG/discovered-agents.json` và cập nhật phần component search trong `CATALOG/index.json`.
