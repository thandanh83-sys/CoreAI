# Core Systems

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Primitive runtime dùng chung: condition engine, diagnostics, event bus, lifecycle state machine, local agent runtime, Python bridge và identity/message buses.

## Phạm vi và cách dùng

Các primitive độc lập engine/provider; lifecycle và scheduling do caller kiểm soát.

## Liên kết và tích hợp

Identity/permission phải do host cung cấp; default-deny khi thiếu quyết định.

## Trạng thái và nguyên tắc vận hành

Không phải distributed control plane hoặc OS sandbox.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
