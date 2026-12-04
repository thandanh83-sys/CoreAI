# Transformers Js Pipeline Adapter

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Adapter gọi Transformers.js pipelineFactory do host inject.

## Phạm vi và cách dùng

Nhận task/model đã được phê duyệt, cache pipeline trong vòng đời adapter và dispose nếu runtime hỗ trợ.

## Liên kết và tích hợp

Manifest hiện disabled; dependency, model weights và end-to-end inference chưa được xác minh.

## Trạng thái và nguyên tắc vận hành

Tests mock contract, không phải benchmark model thật.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
