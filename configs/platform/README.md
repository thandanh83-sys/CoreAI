# Platform configuration

Các file ở đây mô tả profile tham chiếu cho CoreAI. Các file `.example.ini` có giá trị mặc định cụ thể để review/validate, nhưng **chưa được runtime hiện tại tự nạp**.

## Profile

- `ai-platform.example.ini`: cấu hình tổng hợp; giới hạn thực thi, runtime boundary, request schema, taxonomy và các đường dẫn đến profile con.
- `providers.example.ini`: registry adapter/model do host inject; không đăng ký provider hoặc endpoint thật.
- `storage.example.ini`: local state, JSON content, backup, retention và trạng thái remote/vector/object store.
- `agent-runtime.example.ini`: component registry, orchestration, dispatch và memory.
- `retrieval.example.ini`: lexical search/knowledge graph hiện có và các tính năng embedding/vector chưa triển khai.
- `tool-policy.example.ini`: policy quyền thực thi tool.
- `security.example.ini`: identity, authorization, network và privacy boundary.
- `observability.example.ini`: log/metrics/tracing và redaction.

Contracts:
- Request envelope: `../../schemas/platform-request-envelope.schema.json`.
- Resource taxonomy: `../../CATALOG/resource-taxonomy.json`.

## Nguyên tắc cấu hình

1. Giá trị `enabled = false`, `disabled` hoặc `unset` là trạng thái chủ đích khi năng lực chưa được triển khai.
2. Provider chỉ được thêm sau khi có adapter, transport/authentication contract, version pinning, test và owner.
3. Không lưu giá trị credentials trong INI. `*-env-name` chỉ là tên biến môi trường host có thể ánh xạ; CoreAI hiện chưa tự đọc các biến đó.
4. Authentication/principal phải do host tin cậy cung cấp. Không tin `actor` từ request chưa xác thực.
5. Không bật arbitrary code, shell, external write, discovery, vector search hoặc raw prompt logging bằng cách sửa config đơn lẻ.
6. Bảo vệ thư mục dữ liệu bằng quyền truy cập hệ điều hành và mã hóa volume do host quản lý; VersionedStateStore không tự cung cấp mã hóa at-rest.

Validate bằng:

```bash
python scripts/validate-platform-config.py configs/platform/ai-platform.example.ini
python scripts/validate-config-bundle.py
```
