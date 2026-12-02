# Event Bus

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Event bus publish/subscribe cục bộ, tách publisher khỏi consumer.

## Phạm vi và cách dùng

Publish trên listener snapshot; subscription changes áp dụng ở lượt sau; lỗi listener được ghi nhận mà không ngăn các listener khác.

## Liên kết và tích hợp

Consumer tự xử lý event và quyền side effect.

## Trạng thái và nguyên tắc vận hành

Không phụ thuộc Godot Node hoặc engine signal.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
