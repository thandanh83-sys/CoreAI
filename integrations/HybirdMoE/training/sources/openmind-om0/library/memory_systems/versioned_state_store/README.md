# Versioned State Store

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

JSON persistence local có schema version, migration và backup recovery.

## Phạm vi và cách dùng

Ghi qua temporary file, flush và validate; thử recovery từ primary/backup/temp theo contract.

## Liên kết và tích hợp

Caller định nghĩa data schema/validator. File không được component mã hóa.

## Trạng thái và nguyên tắc vận hành

Không lưu credentials hoặc secret trong JSON thuần.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
