# Objective Evaluator

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Read-only evaluator cho objective progress theo điều kiện khai báo.

## Phạm vi và cách dùng

Hỗ trợ `when`/`conditions`, resolver domain-specific và summary status/failures.

## Liên kết và tích hợp

Không mutate campaign state, grant reward hoặc gọi model.

## Trạng thái và nguyên tắc vận hành

Caller cung cấp resolvers và context.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
