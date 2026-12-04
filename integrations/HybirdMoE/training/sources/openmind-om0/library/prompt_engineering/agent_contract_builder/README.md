# Agent Contract Builder

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Builder tạo system/user message contract và validate JSON output structure.

## Phạm vi và cách dùng

Input gồm task, untrusted brief/context và output schema; validator kiểm required fields, types, unexpected keys và bounds.

## Liên kết và tích hợp

Không gọi model, provider, filesystem hoặc network.

## Trạng thái và nguyên tắc vận hành

Caller/evaluator riêng quyết định proposal có được chấp nhận.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
