# Game Content Role Catalog

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Metadata catalog cho 12 specialist role descriptors từ AI Content Studio source.

## Phạm vi và cách dùng

Đây là blueprint/role metadata, không phải 12 agent runtime.

## Liên kết và tích hợp

Không chứa model call, credentials hoặc provider dependency.

## Trạng thái và nguyên tắc vận hành

Workflow host phải review và triển khai riêng nếu muốn dùng role.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
