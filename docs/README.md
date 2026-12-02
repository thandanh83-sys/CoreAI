# Docs

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Mục lục tài liệu kiến trúc, HLD, triển khai, governance, kiểm toán, lộ trình và nghiên cứu của OpenMind.

## Phạm vi và cách dùng

Ưu tiên tài liệu kiến trúc Generative AI, Unified Runtime HLD, repository map, deployment và self-host guide làm nguồn điều hướng.

## Liên kết và tích hợp

Tài liệu con được giữ nguyên đường dẫn để không làm hỏng liên kết, script và tham chiếu catalog.

## Trạng thái và nguyên tắc vận hành

Đọc trạng thái triển khai theo code/tests hiện tại; roadmap hoặc design document không tự chứng minh implementation.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
