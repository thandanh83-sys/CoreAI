# Network Policy Agent

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Bộ phân tích tĩnh, chỉ đọc cho network profile/rule do caller cung cấp.

## Phạm vi và cách dùng

Kiểm tra section, rule count, duplicate và cấu hình rủi ro; giải thích cú pháp rule được hỗ trợ.

## Liên kết và tích hợp

Trả findings có severity và khuyến nghị; input được xem là untrusted.

## Trạng thái và nguyên tắc vận hành

Không fetch URL, chạy script, cài profile, gửi request hoặc sửa thiết bị.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
