# Needs Driven Utility Agent

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Agent quyết định xác định dựa trên nhu cầu, state và config do caller cung cấp.

## Phạm vi và cách dùng

API gồm rank needs, chọn action, advance state, apply interaction và cap offline time.

## Liên kết và tích hợp

Caller sở hữu state/config và lịch tick; không có background worker hoặc database riêng.

## Trạng thái và nguyên tắc vận hành

Không gọi model API và không thực hiện external side effect.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
