# Game Content Qa Agent

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Agent QA xác định cho dữ liệu game Plant, Zombie và Level theo contract được hỗ trợ.

## Phạm vi và cách dùng

Kiểm tra schema và cross-reference khi caller cung cấp collection liên quan; trả validation report có cấu trúc.

## Liên kết và tích hợp

Input do caller cung cấp; workflow khác chịu trách nhiệm sửa dữ liệu.

## Trạng thái và nguyên tắc vận hành

Không sinh nội dung, gọi model provider hoặc tự quét repository game.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
