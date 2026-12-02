# Adapters

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Adapters là ranh giới giữa OpenMind và dịch vụ/runtime do host sở hữu.

## Phạm vi và cách dùng

Model gateway, platform ingress và external-agent adapters có contract riêng; media routing nằm trong `data_and_model_adapters/`.

## Liên kết và tích hợp

Host chịu trách nhiệm TLS, egress allowlist, authentication, tenant isolation, timeout và credential lifecycle.

## Trạng thái và nguyên tắc vận hành

Adapter không tự cấp quyền network hoặc side effect.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
