# CoreAI configuration pack

Thư mục này gom các profile cấu hình theo từng lớp. Mỗi file có hậu tố `.example.ini` là **mẫu đã điền giá trị mặc định**, không phải cấu hình đang được runtime tự động nạp.

## Bản đồ cấu hình

| Profile | Phạm vi | Mặc định |
|---|---|---|
| [Platform](platform/ai-platform.example.ini) | Môi trường, giới hạn thực thi, schema và governance | Development; autonomy tắt |
| [Providers](platform/providers.example.ini) | Adapter/model provider do host inject | Không đăng ký provider |
| [Storage](platform/storage.example.ini) | Local state, content registry, backup và vector storage | Local-only; remote/vector tắt |
| [Agent runtime](platform/agent-runtime.example.ini) | Component registry, orchestration và memory | Chỉ manifest đã bật; dispatch theo caller |
| [Retrieval](platform/retrieval.example.ini) | Lexical search, knowledge graph và RAG boundary | Local lexical/graph; embedding/vector tắt |
| [Tool policy](platform/tool-policy.example.ini) | Quyền shell, network và external write | Tắt |
| [Security](platform/security.example.ini) | Identity, authorization, network và privacy | Default deny; host-managed identity |
| [Observability](platform/observability.example.ini) | Log, metrics, trace và redaction | Không log prompt/output; exporter tắt |
| [Network profile](proxy/vietnam-protection-suite.conf) | Domain block, DNS và routing theo client tương thích | Profile riêng; kiểm tra client trước khi import |

## Sử dụng và triển khai

1. Sao chép file mẫu sang file môi trường riêng, không ghi đè file mẫu trong repository.
2. Chỉ bật provider khi có adapter đã review, transport/auth contract, version pinning và test độc lập.
3. Cấp credentials qua secret manager của host; file cấu hình chỉ được chứa **tên biến môi trường**, không chứa giá trị bí mật.
4. Chỉ bật remote storage, embeddings, vector search, network tools hoặc telemetry sau khi triển khai thành phần tương ứng và hoàn tất review.
5. Dùng profile security cùng policy kiểm soát ở host; các file này không thay thế authentication, authorization, sandbox hoặc approval service.
6. Chạy kiểm tra trước khi commit:

```bash
python scripts/validate-platform-config.py configs/platform/ai-platform.example.ini
python scripts/validate-config-bundle.py
```

## Giới hạn runtime đã xác minh

- Runtime hiện tại là thư viện Node.js/ESM. `ModelProviderRouter` chỉ chọn adapter được caller inject; nó không tự gọi API, đọc credentials, retry hay failover.
- Component registry nạp component theo manifest trong `library/`; không tự thực thi mã trong `sources/`.
- Local retrieval hiện có lexical search và knowledge graph; không được hiểu là vector RAG hoặc embedding inference.
- `VersionedStateStore` là local file persistence, không phải shared/distributed database.
- Các profile này chưa có loader chung. Không thành phần nào được kích hoạt chỉ vì có mặt trong `configs/`.

Không commit API key, token, cookie, session ID, private key, dữ liệu cá nhân hoặc payload người dùng vào bất kỳ file config nào.
