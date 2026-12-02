# Reasoning And Decision

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Deterministic decision primitives trên structured state, metrics và rules.

## Phạm vi và cách dùng

Gồm Objective Evaluator, State Assessment Engine và Utility Engine.

## Liên kết và tích hợp

Các module không tự sinh goal hoặc thực hiện action; caller cung cấp context/config.

## Trạng thái và nguyên tắc vận hành

Không phải general autonomous reasoning model.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
