# Unified Runtime

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Pipeline tích hợp request canonical, kết nối validator, profiler, ingress security, planner, specialist/agents, context ranker, governance, HostAgent và output egress.

## Phạm vi và cách dùng

Request identity đến từ trusted host principal. Agent/Bot chỉ đưa proposal. Governance phân loại respond/plan/execute; chỉ execute mới gọi HostAgent sau approval exact-plan và audit.

## Liên kết và tích hợp

Feedback revision có giới hạn; thiếu adapter/verifier/ledger phải fail closed.

## Trạng thái và nguyên tắc vận hành

Xem `docs/OPENMIND_UNIFIED_RUNTIME_HLD.md`; test ở `library/` và deploy docs.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
