# Validation And Safety

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Validators cho dataset integrity, evidence/tone, few-shot alignment, platform request và source spans.

## Phạm vi và cách dùng

Structural validation giữ findings/evidence; không chứng minh mọi claim là sự thật.

## Liên kết và tích hợp

Principal binding phải dựa vào host authentication.

## Trạng thái và nguyên tắc vận hành

Không dùng một validator hẹp như universal hallucination detector.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
