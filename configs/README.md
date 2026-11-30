<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Bản đồ cấu hình

<p align="center"><em>Cấu hình ghi lại ý định; runtime và policy mới quyết định điều gì được phép chạy.</em></p>

`configs/` lưu các profile tham chiếu của **OpenMind**. Những tệp `.example.ini` dùng để đọc, review và validate; **runtime hiện tại không tự động nạp toàn bộ profile này**.

## Các lớp cấu hình

| Profile | Nội dung | Ranh giới hiện tại |
|---|---|---|
| [Platform](platform/ai-platform.example.ini) | Môi trường, execution boundary, schema và governance | Development; autonomy tắt |
| [Providers](platform/providers.example.ini) | Model/provider adapter do host inject | Chưa đăng ký provider thật |
| [Storage](platform/storage.example.ini) | Local state, registry, backup và lưu trữ mở rộng | Local-first |
| [Agent runtime](platform/agent-runtime.example.ini) | Registry, orchestration và memory | Manifest đã bật |
| [Retrieval](platform/retrieval.example.ini) | Lexical search, graph và RAG boundary | Lexical/graph cục bộ |
| [Tool policy](platform/tool-policy.example.ini) | Shell, network và external write | Mặc định tắt |
| [Security](platform/security.example.ini) | Identity, authorization, network và privacy | Default-deny |
| [Observability](platform/observability.example.ini) | Log, metric, trace và redaction | Exporter tắt |
| [Network profile](proxy/vietnam-protection-suite.conf) | Domain, DNS và routing policy | Profile riêng, cần review |

## Cách đọc và sử dụng

1. Sao chép profile mẫu sang cấu hình riêng của môi trường; **không ghi bí mật vào file mẫu**.
2. Chỉ lưu tên biến môi trường, không lưu giá trị credential.
3. Chỉ bật provider khi adapter, transport/auth contract, version pinning và test đã tồn tại.
4. Không bật remote storage, vector search, network tools hay telemetry nếu thành phần tương ứng chưa được triển khai và review.
5. Dùng kiểm soát ở host cho authentication, authorization, sandbox và approval; INI chỉ mô tả cấu hình.

## Những gì đã được xác định

- Runtime thư viện chính là Node.js/ESM.
- `ModelProviderRouter` chọn adapter do caller inject, không tự gọi API.
- Retrieval có lexical search và knowledge graph; **không đồng nghĩa** embedding hay vector RAG.
- `VersionedStateStore` lưu JSON cục bộ, không phải distributed database.
- Không có loader chung khiến mọi profile trong thư mục tự có hiệu lực.

## Kiểm tra

```bash
python scripts/validate-platform-config.py configs/platform/ai-platform.example.ini
python scripts/validate-config-bundle.py
```

*Giữ trạng thái tắt khi năng lực chưa có thật. ~~Một dòng `enabled=true` không thể thay thế một implementation đã được kiểm chứng.~~*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
