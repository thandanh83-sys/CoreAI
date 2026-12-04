# Capabilities

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Mười một native capabilities có hợp đồng hẹp, được thực thi qua CapabilityRuntime dưới dạng dependency DAG.

## Phạm vi và cách dùng

Các capability bao gồm domain expertise, synthesis, coordination, information management, psychological cues, QA, reading comprehension, presentation, language metadata, evidence calibration và practical planning.

## Liên kết và tích hợp

Runtime giới hạn dependency, concurrency, timeout và cancellation; báo blocked/skipped/unavailable/failed riêng.

## Trạng thái và nguyên tắc vận hành

Handlers deterministic; practical execution chỉ chuẩn bị plan. Side effects thuộc HostAgent.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.


## Deterministic calculation

The shared registry includes a bounded arithmetic expression evaluator. It supports arithmetic precedence, parentheses, powers, constants pi/e and a small allowlist of mathematical functions. It never uses eval, Function constructors or a shell. This is a deterministic capability, not a separate AI model.
