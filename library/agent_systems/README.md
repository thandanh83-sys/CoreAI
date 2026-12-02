# Agent Systems

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Miền agent, planner, dispatch và orchestration.

## Phạm vi và cách dùng

Generative Runtime là composition root; UnifiedRuntime điều phối request; CapabilityRuntime chạy DAG năng lực; HostAgent là side-effect boundary.

## Liên kết và tích hợp

Các agent chuyên biệt gồm QA nội dung game, network policy, needs-driven utility, local knowledge và planner.

## Trạng thái và nguyên tắc vận hành

Agent proposal không phải authorization. Tool execution chỉ qua HostAgent với host policy/approval.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
