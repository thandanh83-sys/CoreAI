# Python Runtime Adapter

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Bridge JSON có giới hạn tới Python module cục bộ đã review.

## Phạm vi và cách dùng

Dùng subprocess argument array, JSON stdin/stdout, timeout và environment được thu hẹp.

## Liên kết và tích hợp

Không cài package hay tải code. Process vẫn thừa hưởng quyền OS của host; đây không phải sandbox.

## Trạng thái và nguyên tắc vận hành

Chỉ bật sau khi review bridge và test input/output bounds.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
