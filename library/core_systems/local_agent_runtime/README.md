# Local Agent Runtime

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Coordinator cho local decisions, validated persistence và lifecycle state.

## Phạm vi và cách dùng

Host gọi initialize/tick; offline elapsed time có cap; action phải thuộc allowlist; snapshot trả defensive copy.

## Liên kết và tích hợp

Dùng NeedsDrivenUtilityAgent, UtilityEngine, VersionedStateStore và LifecycleStateMachine.

## Trạng thái và nguyên tắc vận hành

Không gọi model, network hoặc arbitrary action.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
