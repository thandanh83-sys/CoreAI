# Input Processing

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Components chuẩn hóa input và trích tín hiệu có cấu trúc: document chunking, entity matching, intent rules và Vietnamese text preprocessing.

## Phạm vi và cách dùng

Caller cung cấp dữ liệu/records; output hỗ trợ downstream routing.

## Liên kết và tích hợp

Các heuristic là tín hiệu, không phải bằng chứng sự thật hoặc chắc chắn về intent.

## Trạng thái và nguyên tắc vận hành

Không gọi model hoặc truy cập mạng nếu không có adapter riêng.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
