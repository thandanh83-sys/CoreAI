# Sequence Scheduler

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Scheduler chạy function steps tuần tự, có delay, cancellation và stale-run protection.

## Phạm vi và cách dùng

Mỗi instance chỉ cho phép một run; lỗi step thông thường được trả caller.

## Liên kết và tích hợp

Không spawn game entities hoặc hiểu domain-specific wave semantics.

## Trạng thái và nguyên tắc vận hành

Side effects phải được authorize ở workflow/host.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
