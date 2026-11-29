# CoreAI Library
### Nơi ý tưởng phải đi qua hợp đồng trước khi trở thành năng lực.

`library/` là phần lõi có thể được registry nhận diện của CoreAI. Mỗi component ở đây cần có danh tính, phạm vi trách nhiệm và cách kiểm tra rõ ràng. Đây là nơi mã được chuyển hóa từ nghiên cứu thành cấu phần có thể tái sử dụng — không phải nơi chứa mọi thứ từng được tìm thấy.

## Cách thư viện vận hành

Registry đọc manifest `component.json` trong cây `library/` và chỉ nạp những mục được bật. Việc thêm component không đòi hỏi một danh sách import trung tâm mới.

- Registry tổng quát: `core_systems/component_registry.js`
- Agent registry: `agent_systems/registry.js`
- Manifest contract: `component.schema.json`
- Hướng dẫn: [Adding Components](../docs/ADDING_COMPONENTS.md)

Một component được phát hiện không mặc nhiên là production-ready. Trạng thái phải được đánh giá qua mã nguồn, hợp đồng, test, dependency và CI.

## Các miền năng lực

| Miền | Trách nhiệm |
|---|---|
| `input_processing/` | Chuẩn hóa, phân đoạn, nhận diện intent và thực thể |
| `knowledge_systems/` | Registry JSON, cache, lexical search và graph quan hệ |
| `memory_systems/` | Context, task memory, state persistence và experience archive |
| `reasoning_and_decision/` | Đánh giá mục tiêu, metric và lựa chọn theo luật |
| `agent_systems/` | Agent facade, planner, dispatch và workflow |
| `conversation_systems/` | Luật hội thoại và câu hỏi có cấu trúc |
| `prompt_engineering/` | Hợp đồng prompt, lint và đánh giá có cấu trúc |
| `validation_and_safety/` | Kiểm định dữ liệu, bằng chứng và ranh giới an toàn |
| `core_systems/` | Lifecycle, event, messaging, diagnostics và runtime bridge |
| `governance/` | Scope, safety preflight và audit metadata |
| `evolution/` | So sánh benchmark và đề xuất cải tiến có kiểm duyệt |
| `specialized_ai/` | Năng lực chuyên biệt theo miền |
| `tools_and_automation/` | Scheduler và công cụ thực thi có hợp đồng |
| `adapters/`, `data_and_model_adapters/` | Ranh giới kết nối do host cung cấp |
| `templates/` | Khuôn khởi tạo component mới |
| `experimental/`, `unclassified/` | Vùng thử nghiệm và phân loại tạm thời |

## Những điều thư viện hiện không tự làm

- Không tự gọi API model hoặc tự quản lý credentials.
- Không tự tải dependency hay thực thi mã trong `sources/`.
- Không cung cấp sẵn một gateway đa nền tảng, distributed database hay vector-RAG service hoàn chỉnh.
- Không biến các rule engine, lexical search hay deterministic planner thành LLM.
- Không tự cấp quyền cho shell, network hoặc external write.

Các adapter và transport cần thiết phải được host tin cậy inject, kiểm soát và kiểm thử.

## Từ ý tưởng đến component

1. Xác định một trách nhiệm nhỏ, không chồng lấn với component hiện có.
2. Kiểm tra [duplicate/overlap catalog](../CATALOG/duplicates.json) và dependency.
3. Tạo manifest, entrypoint, contract và test.
4. Ghi provenance nếu chuyển hóa từ nguồn ngoài.
5. Chạy catalog build và toàn bộ test liên quan.
6. Chỉ bật `enabled: true` sau khi review hoàn tất.

```bash
npm --prefix library run catalog:build
npm --prefix library test
```

*Thư viện tốt không phải thư viện có nhiều module nhất. Đó là thư viện mà mỗi module biết mình được phép làm gì — và biết cả điều mình không được phép làm.*