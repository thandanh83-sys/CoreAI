<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Profile nền tảng

<p align="center"><em>Các đường biên của runtime, provider, dữ liệu và quyền thực thi.</em></p>

Thư mục này chứa các file cấu hình mẫu cho những lớp nền tảng của OpenMind. Chúng đồng bộ tên gọi và trạng thái, nhưng **chưa được runtime tự động nạp**.

## Hồ sơ cấu hình

- `ai-platform.example.ini` — môi trường, request envelope và profile tổng hợp.
- `providers.example.ini` — adapter/model do host cung cấp.
- `storage.example.ini` — local state, JSON content, backup và remote storage tùy chọn.
- `agent-runtime.example.ini` — registry, orchestration, dispatch và memory.
- `retrieval.example.ini` — lexical search, knowledge graph, embedding/vector boundary.
- `tool-policy.example.ini` — quyền với công cụ và side effect.
- `security.example.ini` — principal, authorization, network và privacy.
- `observability.example.ini` — logging, metric, tracing và redaction.

## Hợp đồng liên quan

- [Platform Request Envelope](../../schemas/platform-request-envelope.schema.json)
- [Resource Taxonomy](../../CATALOG/resource-taxonomy.json)

## Nguyên tắc vận hành

1. `disabled`, `unset` và `enabled=false` là trạng thái có chủ đích.
2. Provider chỉ được thêm sau khi có adapter, transport/auth contract, version pinning và test.
3. Hậu tố `-env-name` là tên biến môi trường host có thể ánh xạ; OpenMind không tự đọc credential từ profile này.
4. Principal phải do host tin cậy xác thực; không tin trường `actor` chưa xác thực.
5. Không bật arbitrary code, shell, external write, discovery hoặc vector search chỉ bằng sửa INI.
6. Bảo vệ dữ liệu bằng quyền hệ điều hành và cơ chế mã hóa do host quản lý; `VersionedStateStore` không tự mã hóa at-rest.

## Validate

```bash
python scripts/validate-platform-config.py configs/platform/ai-platform.example.ini
python scripts/validate-config-bundle.py
```

**Cấu hình là bản mô tả. Quyền thực thi phải được bảo vệ ở đúng lớp bằng code, identity và policy.**

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
