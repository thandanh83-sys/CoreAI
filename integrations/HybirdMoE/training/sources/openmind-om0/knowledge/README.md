# Knowledge

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Kho nội dung tri thức được tuyển chọn có provenance, tách biệt với `sources/` là snapshot nghiên cứu/upstream.

## Phạm vi và cách dùng

Mỗi record cần stable ID, nguồn/version, license, phân loại, reviewer và giới hạn.

## Liên kết và tích hợp

Knowledge runtime nằm trong `library/knowledge_systems/`; các data assets có cấu trúc cần giữ source reference.

## Trạng thái và nguyên tắc vận hành

Không đưa secret hoặc dữ liệu cá nhân vào kho chung; retrieval không được ghi đè policy.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
