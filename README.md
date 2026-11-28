# CoreAI — AI Component Library

Kho thành phần AI được tổ chức theo **chức năng kỹ thuật**, không theo tên dự án nguồn. CoreAI hỗ trợ thêm AI, agent, system, module, tool, model, provider, prompt và adapter thông qua manifest tự khai báo.

## Cấu trúc

- `library/`: thành phần có thể tái sử dụng và registry tự nạp.
- `sources/`: snapshot mã nguồn gốc; không tự động thực thi.
- `configs/`: profile cấu hình phụ trợ như proxy/DNS.
- `CATALOG/`: danh mục module, agent, profile và tìm kiếm.
- `docs/`: kiến trúc, mở rộng và kiểm định.

## Thêm thành phần mới

Đọc [docs/ADDING_COMPONENTS.md](docs/ADDING_COMPONENTS.md). Tạo một thư mục chức năng có `component.json` và `index.js`, bật `enabled: true` sau khi review. Không cần sửa registry, danh sách import hoặc router trung tâm.

```bash
npm --prefix library run catalog:build
npm --prefix library test
```

## Registry

- Generic registry: `library/core_systems/component_registry.js`
- Agent registry: `library/agent_systems/registry.js`
- Component schema: `library/component.schema.json`
- Templates: `library/templates/`

Registry chỉ quét `library/` và nạp component có `enabled: true`. Việc nạp mã cục bộ có thực thi code; phải review trước khi bật. Không tự cài dependencies hoặc chạy mã từ xa.

## Network Policy Agent

- Agent: `library/agent_systems/network_policy_agent/`
- Profile: `configs/proxy/vietnam-protection-suite.conf`
- Integration: [docs/AI_AGENT_INTEGRATION.md](docs/AI_AGENT_INTEGRATION.md)

Agent phân tích cấu hình read-only, trả báo cáo cho AI diễn giải. Không thực thi script hay thay đổi cấu hình thiết bị.

## Trạng thái

CoreAI đã có manifest-based discovery và registry dùng chung. Các bản nguồn vẫn được giữ nguyên. Việc một component được phát hiện không đồng nghĩa đã được kiểm định hoặc sẵn sàng production.
