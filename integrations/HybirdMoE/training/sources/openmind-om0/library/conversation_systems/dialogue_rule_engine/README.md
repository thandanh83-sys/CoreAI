# Dialogue Rule Engine

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Engine chọn dialogue được biên soạn sẵn và đánh giá điều kiện tương tác.

## Phạm vi và cách dùng

Hỗ trợ flag, knowledge ID, context, priority và first-visit/revisit behavior; trả missing requirements có cấu trúc.

## Liên kết và tích hợp

Caller cung cấp records/context; engine chỉ đọc.

## Trạng thái và nguyên tắc vận hành

Không tự tạo hội thoại hoặc gọi model.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
