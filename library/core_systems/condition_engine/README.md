# Condition Engine

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Engine đánh giá condition declarative mà không mutate state.

## Phạm vi và cách dùng

Hỗ trợ all/any/none flags, knowledge requirements, equality/range và active-challenge constraints.

## Liên kết và tích hợp

API `evaluateConditions`, `matchesConditions`, `evaluateGate`; context do caller cung cấp.

## Trạng thái và nguyên tắc vận hành

Không load record, gọi model hoặc truy cập mạng.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
