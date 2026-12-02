# Output Processing

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Output helpers để merge extraction passes và chuẩn hóa response envelope.

## Phạm vi và cách dùng

Giữ source spans/provenance; response normalizer trả answer/detail/source/meta và không render HTML.

## Liên kết và tích hợp

Thiếu grounding không được biến thành khẳng định chắc chắn.

## Trạng thái và nguyên tắc vận hành

Formatting không đồng nghĩa fact verification.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
