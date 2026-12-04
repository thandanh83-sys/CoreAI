# Benchmarks

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Benchmark contracts cho governance, memory, Skill Forge và HostAgent; không phải benchmark runner độc lập.

## Phạm vi và cách dùng

JSON suites mô tả ID/metric/threshold; `scripts/validate-benchmarks.py` kiểm cấu trúc. Runner do host cung cấp.

## Liên kết và tích hợp

EvolutionEngine chỉ nhận report đã chạy trong sandbox/worktree được review.

## Trạng thái và nguyên tắc vận hành

Candidate tốt hơn baseline chỉ đủ điều kiện human review, không được tự deploy/merge.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
