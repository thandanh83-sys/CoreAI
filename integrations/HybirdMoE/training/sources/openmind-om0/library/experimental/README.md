# Experimental

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Vùng cách ly cho component chưa đủ điều kiện vào catalog active.

## Phạm vi và cách dùng

Mỗi thử nghiệm cần manifest disabled, giả thuyết, giới hạn, test data và promotion criteria.

## Liên kết và tích hợp

Sau review, chuyển vào domain chính xác hoặc loại bỏ.

## Trạng thái và nguyên tắc vận hành

Không tính thử nghiệm như component sẵn sàng.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
