# Tools And Automation

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Scheduling/automation primitives có execution contract tường minh.

## Phạm vi và cách dùng

SequenceScheduler điều phối async steps do caller cung cấp; policy/authorization thuộc host.

## Liên kết và tích hợp

Không tự cấp side-effect permission.

## Trạng thái và nguyên tắc vận hành

Mỗi step cần timeout, cancellation và error behavior được xác định.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
