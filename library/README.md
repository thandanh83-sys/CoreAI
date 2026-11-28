# CoreAI Library

Thư viện phân loại theo nhiệm vụ kỹ thuật, hỗ trợ nhiều ngôn ngữ và loại thành phần.

## Manifest-driven registry

Mỗi thành phần mới được đặt trong nhóm chức năng phù hợp và tự mô tả bằng `component.json`. Registry quét đệ quy `library/`, chỉ nạp manifest có `enabled: true`, sau đó đăng ký vào kho chung.

- Generic registry: `core_systems/component_registry.js`
- Agent facade: `agent_systems/registry.js`
- Schema: `component.schema.json`
- Mẫu: `templates/agent/` và `templates/module/`
- Hướng dẫn: `../docs/ADDING_COMPONENTS.md`

Các loại thường dùng: `agent`, `system`, `module`, `tool`, `model`, `provider`, `prompt`, `adapter`. Có thể thêm type mới mà không sửa registry.

## Nguyên tắc

- Chỉ `component.json` là hợp đồng đăng ký; không sửa danh sách import trung tâm.
- Agent phải có `agentInfo.key`, `agentInfo.capabilities` và method tương ứng.
- Hệ thống/module có thể có entrypoint chạy được hoặc chỉ có metadata.
- Không tự cài dependencies; khai báo rồi review/cài riêng.
- Chỉ bật `enabled: true` sau khi kiểm tra code.
- `sources/` là bản gốc, không được registry quét hoặc thực thi.
- Được phát hiện không có nghĩa là READY.

## Lệnh

```bash
npm --prefix library run catalog:build
npm --prefix library test
```

Lệnh catalog sinh `CATALOG/discovered-components.json`, `CATALOG/discovered-agents.json` và cập nhật phần component search trong `CATALOG/index.json`.
