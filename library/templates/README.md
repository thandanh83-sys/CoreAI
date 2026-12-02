# Templates

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Starter templates cho component/agent manifest và entrypoint.

## Phạm vi và cách dùng

Copy template vào đúng domain, thay identifier/contract/dependencies và giữ disabled cho tới khi review.

## Liên kết và tích hợp

Sau khi thêm, build catalog và chạy library test suite.

## Trạng thái và nguyên tắc vận hành

Template không phải implementation hoặc readiness evidence.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
