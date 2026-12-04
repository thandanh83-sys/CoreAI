# Unclassified

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Khu vực tạm cho module chưa được phân loại; hiện không có component active.

## Phạm vi và cách dùng

Chuyển module sang category mô tả đúng trách nhiệm trước khi đăng ký/bật.

## Liên kết và tích hợp

Cần manifest, entrypoint, tests và ownership boundary.

## Trạng thái và nguyên tắc vận hành

Không dùng thư mục này để tăng số lượng component.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
