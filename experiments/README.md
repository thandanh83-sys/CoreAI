# Experiments

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Không gian nghiên cứu, giả thuyết, benchmark và đánh giá candidate có thể tái lập.

## Phạm vi và cách dùng

Mỗi experiment ghi dataset provenance/license, commit, model version, prompt/config, môi trường, metric, kết quả và giới hạn.

## Liên kết và tích hợp

Capability Fusion Lab là thử nghiệm nội bộ; xem `capability-fusion-lab/README.md`.

## Trạng thái và nguyên tắc vận hành

Benchmark không cấp quyền triển khai, không chứng minh an toàn tổng quát và không thay thế review.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
