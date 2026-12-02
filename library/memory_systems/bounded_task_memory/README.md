# Bounded Task Memory

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Store metadata task tối thiểu có retention cap.

## Phạm vi và cách dùng

Lưu opaque task ID, agent key, outcome label và timestamp; không lưu prompt, model output hoặc secret.

## Liên kết và tích hợp

VersionedStateStore đảm nhiệm persistence/recovery; caller sở hữu retention configuration.

## Trạng thái và nguyên tắc vận hành

Không dùng như conversation transcript store.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
