# Memory Systems

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Các memory components có data contract và retention boundary riêng.

## Phạm vi và cách dùng

Gồm BoundedTaskMemory, ConversationContextMemory, ExperienceArchive, GridMemory, UnifiedMemory và VersionedStateStore.

## Liên kết và tích hợp

UnifiedMemory là append-only provenance ledger hỗ trợ retract/supersede; local assistant adapter hiện truy hồi lexical trong scope.

## Trạng thái và nguyên tắc vận hành

Memory không đồng nghĩa model training. Bảo vệ file và backup ở host; JSON state không tự mã hóa at-rest.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
