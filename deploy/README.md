# Deploy

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Baseline triển khai container self-hosted cho Generative API và native OM-0 model service; không phải public production service turnkey.

## Phạm vi và cách dùng

API chạy Node 22; OM-0 phục vụ trên private Compose network, model port không publish ra host. PostgreSQL dùng cho shared audit ledger. Authentication và execution extensions do host cung cấp.

## Liên kết và tích hợp

Cấu hình compose, Dockerfiles và host adapter templates nằm trong `deploy/`. Xem thêm `docs/SELF_HOSTED_ASSISTANT_SETUP.md`.

## Trạng thái và nguyên tắc vận hành

Cần checkpoint OM-0 đã huấn luyện, secret do host quản lý, auth adapter thật, execution host được review, TLS/reverse proxy và kiểm thử deployment.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
