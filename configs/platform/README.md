# Platform Configuration
### Những đường biên của một nền tảng chưa trao quyền cho điều chưa được kiểm chứng.

Các file trong thư mục này mô tả cấu hình tham chiếu cho platform CoreAI. Chúng giúp thống nhất cách gọi tên năng lực, trạng thái và ranh giới giữa các lớp; chúng **chưa được runtime hiện tại tự động nạp**.

## Hồ sơ cấu hình

- `ai-platform.example.ini` — bản đồ tổng hợp môi trường, execution boundary, request schema, taxonomy và profile con.
- `providers.example.ini` — adapter/model do host inject; không đăng ký endpoint thật.
- `storage.example.ini` — local state, JSON content, backup, retention và trạng thái remote/vector/object store.
- `agent-runtime.example.ini` — registry, orchestration, dispatch và memory.
- `retrieval.example.ini` — lexical search, knowledge graph và phần embedding/vector chưa triển khai.
- `tool-policy.example.ini` — quyền thực thi tool.
- `security.example.ini` — identity, authorization, network và privacy.
- `observability.example.ini` — logging, metrics, tracing và redaction.

## Hợp đồng liên quan

- Request envelope: [platform-request-envelope.schema.json](../../schemas/platform-request-envelope.schema.json).
- Resource taxonomy: [resource-taxonomy.json](../../CATALOG/resource-taxonomy.json).

## Nguyên tắc vận hành

1. `enabled = false`, `disabled` hoặc `unset` là trạng thái có chủ đích khi năng lực chưa tồn tại.
2. Provider chỉ được thêm sau khi có adapter, transport/authentication contract, version pinning, test và owner.
3. Không lưu giá trị credential trong INI. Hậu tố `-env-name` chỉ là tên biến môi trường host có thể ánh xạ; CoreAI chưa tự đọc các biến đó.
4. Principal phải do host tin cậy xác thực. Không tin trường `actor` trong request chưa xác thực.
5. Không bật arbitrary code, shell, external write, discovery, vector search hay raw prompt logging chỉ bằng cách sửa cấu hình.
6. Bảo vệ thư mục dữ liệu bằng quyền hệ điều hành và mã hóa volume do host quản lý; `VersionedStateStore` không tự mã hóa dữ liệu at-rest.

## Validate

```bash
python scripts/validate-platform-config.py configs/platform/ai-platform.example.ini
python scripts/validate-config-bundle.py
```

*Cấu hình chỉ mô tả ý định. Quyền thực thi phải được bảo vệ bằng code, identity và policy ở đúng lớp.*