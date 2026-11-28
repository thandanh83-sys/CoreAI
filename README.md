# CoreAI — AI Component Library

Kho thành phần AI được phân loại theo **chức năng kỹ thuật**, không theo tên dự án cung cấp mã nguồn.

## Cách tổ chức

- library/: các nhóm chức năng chuẩn để tìm, phân loại và phát triển module AI.
- sources/: bản sao nguyên gốc của mã nguồn đã nhập; giữ đường dẫn và ngữ cảnh ban đầu.
- configs/: tài nguyên cấu hình phụ trợ như proxy/DNS; không trộn vào thư viện AI.
- CATALOG/: danh mục module, agent, profile, từ khóa, nguồn gốc và phụ thuộc.
- docs/: kiến trúc, quy tắc phân loại và tình trạng kiểm định.

## Tìm module và agent

1. Tra CATALOG/index.json theo từ khóa hoặc tên chức năng.
2. Mở CATALOG/modules.json để xem module và năng lực.
3. Mở CATALOG/agents.json để xem agent, intents và entrypoint.
4. Dùng source_paths để mở mã nguồn nguyên bản trong sources/.

## AI + Network Policy Agent

- Agent: library/agent_systems/network_policy_agent/
- Registry: library/agent_systems/registry.js
- Profile: configs/proxy/vietnam-protection-suite.conf
- Luồng kết nối và ranh giới thực thi: docs/AI_AGENT_INTEGRATION.md

Agent phân tích cấu hình ở chế độ read-only, trả báo cáo có cấu trúc để AI/orchestrator diễn giải. Agent không thực thi script, không gọi mạng và không áp cấu hình lên thiết bị.

## Nguyên tắc

- Tên dự án nguồn chỉ được lưu trong metadata provenance; không dùng làm tên nhóm thư viện.
- Module có cùng nhiệm vụ được gom theo năng lực; module khác nhiệm vụ không bị gộp chỉ vì cùng dự án.
- Không đánh dấu READY nếu chưa kiểm tra phụ thuộc, API, bảo mật và test.
- Cấu hình mạng và tiện ích vận hành không được gắn nhãn AI module nếu không có chức năng AI thực chất.
- Mọi thay đổi cấu hình có ảnh hưởng kết nối phải được người dùng xem xét và chấp thuận.

## Trạng thái

Đã có lớp phân loại chức năng, registry agent CoreAI và catalog tìm kiếm. Các mã nguồn gốc vẫn được giữ nguyên dưới sources/. Chưa có module nào được xác nhận READY và chưa tuyên bố tương thích runtime với mọi proxy client.

Xem library/README.md, CATALOG/modules.json, CATALOG/agents.json, CATALOG/network-profiles.json và docs/LIBRARY_ARCHITECTURE.md.
