# Expert Systems

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Contract và registry cho executable domain specialists dùng chung.

## Phạm vi và cách dùng

Expert có stable ID/domain/keywords và handler bounded; Vietnamese literature adapter chỉ đăng ký specialist có dependency ready.

## Liên kết và tích hợp

Agent tham chiếu Expert ID; không nhân bản logic domain.

## Trạng thái và nguyên tắc vận hành

Không đăng ký domain label khi chưa có handler/test.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
