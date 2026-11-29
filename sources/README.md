# Source Archive

Kho lưu trữ nghiên cứu của CoreAI. Tên thư mục phản ánh **năng lực/chức năng được nghiên cứu hoặc chuyển hóa**, không thay thế danh tính upstream.

## Bản đồ nguồn

| Thư mục | Nguồn upstream | Nội dung được giữ | Tình trạng trong CoreAI |
|---|---|---|---|
| `vietnamese-knowledge-and-retrieval/` | [thandanh83-sys/van_hien](https://github.com/thandanh83-sys/van_hien) | NLP tiếng Việt, truy xuất tri thức, hội thoại, memory và data workflows | 44 tệp chọn lọc; nhiều capability đã được chuyển hóa |
| `prompt-quality-evaluation/` | [thandanh83-sys/Prompt](https://github.com/thandanh83-sys/Prompt) | Rule taxonomy, prompt classification, report validation và scoring | 6 tệp; phần deterministic đã được chuyển hóa |
| `game-content-validation/` | [thandanh83-sys/Plants-vs.-Zombies](https://github.com/thandanh83-sys/Plants-vs.-Zombies) | Content schema, validation và game event examples | 34 tệp chọn lọc; game runtime không được kích hoạt |
| `simulation-agent-behavior/` | [thandanh83-sys/Dungeon](https://github.com/thandanh83-sys/Dungeon) | Agent simulation, needs, state, behavior và save/content patterns | 22 tệp chọn lọc; GDScript/Godot chỉ để tham khảo |
| `document-extraction-grounding/` | [google/langextract](https://github.com/google/langextract) | Phân đoạn tài liệu, trích xuất có cấu trúc, căn chỉnh span và grounding theo nguồn | 151 tệp văn bản upstream; Apache-2.0; 6 ảnh được lập chỉ mục riêng |

## Quy tắc lưu trữ

- Tên thư mục là tên chức năng nội bộ; trường `repository`, URL và commit trong `CATALOG/repositories.json` mới là provenance upstream.
- Snapshot chọn lọc không được gọi là mirror đầy đủ.
- License chưa xác minh phải được giữ nguyên trạng thái chưa xác minh; không tự suy đoán quyền phân phối.
- Source archive không được registry quét, import hay thực thi.
- Component hoạt động phải nằm trong `library/`, có manifest, contract, test và provenance.
- Nguồn chưa tích hợp vẫn được giữ nếu có giá trị nghiên cứu; ghi rõ lý do source-only trong `docs/IMPORT_STATUS.md`.

Xem [Import Status](../docs/IMPORT_STATUS.md), [Third-party Notices](../docs/THIRD_PARTY_NOTICES.md) và các source-review reports trong `docs/`.
