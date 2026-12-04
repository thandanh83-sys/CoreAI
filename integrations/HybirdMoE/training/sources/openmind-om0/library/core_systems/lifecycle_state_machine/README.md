# Lifecycle State Machine

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

State machine kiểm soát vòng đời qua transition đã khai báo.

## Phạm vi và cách dùng

Transition không hợp lệ bị từ chối và không đổi state; subscriber nhận thông báo transition hợp lệ.

## Liên kết và tích hợp

Caller sở hữu scheduler, rendering và application lifecycle.

## Trạng thái và nguyên tắc vận hành

Không tự chạy nền hoặc tạo timer.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
