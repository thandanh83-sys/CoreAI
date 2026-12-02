# Ai Systems

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Registry và competency framework cho non-generative AI systems.

## Phạm vi và cách dùng

Bao gồm classical ML algorithms và deterministic specialist modules; generative models/provider routing nằm ngoài registry này.

## Liên kết và tích hợp

Training execution yêu cầu approved data, provenance, holdout metrics và human review. Deterministic modules dùng regression fixtures, không fine-tune weights.

## Trạng thái và nguyên tắc vận hành

Curriculum không tự chạy job hoặc cấp modality/tool permission.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
