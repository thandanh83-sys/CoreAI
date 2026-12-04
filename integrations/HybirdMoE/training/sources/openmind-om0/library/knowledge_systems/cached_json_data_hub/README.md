# Cached Json Data Hub

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Read-only JSON collection loader với cache/change detection.

## Phạm vi và cách dùng

Filename là record ID; kiểm path nằm trong configured root; trả defensive copy.

## Liên kết và tích hợp

Không ghi source, fetch remote hoặc execute nội dung JSON.

## Trạng thái và nguyên tắc vận hành

Khác JSON Content Registry: ID lấy từ filename, không phải field id.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
