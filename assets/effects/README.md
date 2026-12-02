# Effects

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Thư viện hiệu ứng giao diện CSS/JS đã được điều chỉnh theo visual language của OpenMind.

## Phạm vi và cách dùng

Phân biệt hiệu ứng đã nối vào website với recipe chỉ lưu để tái sử dụng. Không bật hiệu ứng chỉ vì file tồn tại.

## Liên kết và tích hợp

Nguồn và trạng thái asset nằm trong `registry.json`; website entrypoint ở `index.html`, `css/` và `js/`.

## Trạng thái và nguyên tắc vận hành

Tôn trọng reduced-motion, accessibility và không thêm dependency ngoài nếu không cần.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
