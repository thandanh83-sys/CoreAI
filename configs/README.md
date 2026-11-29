# Configuration Atlas
### Bản đồ cấu hình cho một hệ thống biết giới hạn của chính mình.

`configs/` lưu các profile tham chiếu của CoreAI. Những file `.example.ini` là mẫu có giá trị mặc định để đọc, review và validate; chúng **không được runtime hiện tại tự động nạp**.

## Các lớp cấu hình

| Profile | Vai trò | Trạng thái mặc định |
|---|---|---|
| [Platform](platform/ai-platform.example.ini) | Môi trường, giới hạn thực thi, schema và governance | Development; autonomy tắt |
| [Providers](platform/providers.example.ini) | Adapter/model do host inject | Chưa đăng ký provider |
| [Storage](platform/storage.example.ini) | Local state, content registry, backup và storage mở rộng | Local-only |
| [Agent runtime](platform/agent-runtime.example.ini) | Registry, orchestration và memory | Chỉ manifest đã bật |
| [Retrieval](platform/retrieval.example.ini) | Lexical search, graph và RAG boundary | Local lexical/graph |
| [Tool policy](platform/tool-policy.example.ini) | Shell, network và external write | Tắt |
| [Security](platform/security.example.ini) | Identity, authorization, network và privacy | Default deny |
| [Observability](platform/observability.example.ini) | Log, metrics, trace và redaction | Exporter tắt |
| [Network profile](proxy/vietnam-protection-suite.conf) | Domain block, DNS và routing | Profile riêng, cần kiểm tra client |

## Quy trình sử dụng

1. Sao chép profile mẫu sang cấu hình riêng của môi trường; không sửa mẫu để chứa bí mật.
2. Chỉ khai báo tên biến môi trường trong file cấu hình. Credentials phải do secret manager của host quản lý.
3. Chỉ bật provider khi adapter, transport/auth contract, version pinning và test đã tồn tại.
4. Chỉ bật remote storage, embedding, vector search, network tool hoặc telemetry sau khi thành phần tương ứng được triển khai và review.
5. Kết hợp profile security với kiểm soát thực tế ở host; một file INI không thay thế authentication, authorization, sandbox hay approval service.

## Ranh giới đã xác minh

- Runtime hiện tại là thư viện Node.js/ESM; `ModelProviderRouter` chọn adapter do caller inject, không tự gọi API.
- Registry nạp component từ `library/`, không thực thi `sources/`.
- Retrieval hiện có lexical search và knowledge graph; không đồng nghĩa vector RAG hay embedding inference.
- `VersionedStateStore` lưu JSON cục bộ, không phải shared/distributed database.
- Chưa có loader chung khiến các profile trong thư mục này tự có hiệu lực.

## Kiểm tra

```bash
python scripts/validate-platform-config.py configs/platform/ai-platform.example.ini
python scripts/validate-config-bundle.py
```

*Trong CoreAI, một năng lực chưa được triển khai phải được thể hiện bằng trạng thái tắt — không phải bằng một dòng cấu hình mang dáng vẻ đã sẵn sàng.*