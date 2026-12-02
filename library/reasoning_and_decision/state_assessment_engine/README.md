# State Assessment Engine

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Engine chuẩn hóa numeric metrics thành aggregate score và configured state label.

## Phạm vi và cách dùng

Hỗ trợ metric weights, higher/lower-is-better direction và score bands; từ chối missing/non-finite/invalid ranges.

## Liên kết và tích hợp

Có thể được gọi từ NeedsDrivenUtilityAgent hoặc LocalAgentRuntime khi cấu hình.

## Trạng thái và nguyên tắc vận hành

Không gọi model hoặc truy cập database/network.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
