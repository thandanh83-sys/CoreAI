# CoreAI — AI Component Library

Kho thành phần AI được tổ chức theo **chức năng kỹ thuật**, không theo tên dự án nguồn. CoreAI hướng tới các hệ thống AI tự xây dựng; mã nguồn từ repository khác chỉ được nghiên cứu, phân tích và chuyển hóa thành module độc lập. Không đưa API model của bên thứ ba vào đường suy luận lõi.

## Cấu trúc

- `library/`: thành phần có thể tái sử dụng và registry tự nạp.
- `sources/`: snapshot mã nguồn tham khảo; không tự động thực thi.
- `configs/`: profile cấu hình phụ trợ.
- `CATALOG/`: danh mục module, agent, profile và tìm kiếm.
- `docs/`: kiến trúc, mở rộng và kiểm định.

## Thành phần hiện có

- **Prompt Linter Core**: `library/prompt_engineering/prompt_linter/` — phân loại prompt, rubric, danh mục lỗi, kiểm định báo cáo, tính điểm trọng số và chuẩn bị hợp đồng đánh giá. Đây là lớp Python độc lập, không gọi API model.
- **Network Policy Agent**: `library/agent_systems/network_policy_agent/` — phân tích cấu hình mạng ở chế độ chỉ đọc.

## Thêm thành phần mới

Đọc [docs/ADDING_COMPONENTS.md](docs/ADDING_COMPONENTS.md). Tạo một thư mục chức năng có `component.json`; thêm mã theo runtime phù hợp. Không cần sửa registry hoặc router trung tâm để component được phát hiện.

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```

## Registry

- Generic registry: `library/core_systems/component_registry.js`
- Agent registry: `library/agent_systems/registry.js`
- Component schema: `library/component.schema.json`
- Templates: `library/templates/`

Registry chỉ quét `library/`; snapshot trong `sources/` không được import hoặc thực thi tự động. Runtime Node.js hiện chỉ thực thi entrypoint JavaScript/ESM; component Python hiện được catalog dưới dạng metadata cho đến khi có Python runtime adapter.

## Nguyên tắc độc lập

- Không dùng Groq, OpenAI, DeepSeek, Gemini hoặc API model bên ngoài làm lõi suy luận.
- Không nhập các provider adapter từ source snapshots vào runtime.
- Không coi component được phát hiện là component đã kiểm định.
- Chỉ tích hợp sau khi review mã, dependency, side effect và kiểm thử.

Xem [docs/PROMPT_SOURCE_REVIEW.md](docs/PROMPT_SOURCE_REVIEW.md) để biết kết quả phân tích repository Prompt và các tích hợp dịch vụ đã loại khỏi phần dùng lại.
