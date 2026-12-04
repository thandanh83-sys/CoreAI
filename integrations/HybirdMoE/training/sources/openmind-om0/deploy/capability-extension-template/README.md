# Capability Extension Template

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Starter extension giới hạn, hiện cung cấp capability kiểm tra text chỉ đọc.

## Phạm vi và cách dùng

Không có shell, filesystem, SQL, arbitrary network hay write capability; verifyApproval mặc định từ chối.

## Liên kết và tích hợp

Copy ra thư mục extension do deployment quản lý và mount read-only theo `OPENMIND_CAPABILITY_MODULE`.

## Trạng thái và nguyên tắc vận hành

Mọi capability mới cần schema, authorization, timeout, size limits, audit và integration tests.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
