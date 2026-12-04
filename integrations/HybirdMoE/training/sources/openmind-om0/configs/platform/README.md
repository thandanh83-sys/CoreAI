# Platform

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Tập hợp profile `.example.ini` cho platform, provider, storage, agent runtime, retrieval, tool policy, security và observability.

## Phạm vi và cách dùng

Các file mẫu không phải secret store và không tự động có hiệu lực trong runtime.

## Liên kết và tích hợp

Liên kết schema request envelope và resource taxonomy ở `../../schemas/`.

## Trạng thái và nguyên tắc vận hành

Principal phải do host xác thực; không bật shell, external write, vector search hoặc network chỉ bằng sửa INI.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
