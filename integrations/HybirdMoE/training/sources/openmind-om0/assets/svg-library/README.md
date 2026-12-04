# Svg Library

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Thư viện SVG dùng chung, đặt phẳng trong thư mục này; provenance và license theo dõi tại `registry.json`.

## Phạm vi và cách dùng

Dùng symbol và viewBox có tên ổn định; không phân thư mục theo repository nguồn.

## Liên kết và tích hợp

Kiểm tra mọi tham chiếu trong HTML/CSS/JS sau khi thêm hoặc đổi tên asset.

## Trạng thái và nguyên tắc vận hành

Không suy đoán quyền sử dụng từ khả năng xem/tải file.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
