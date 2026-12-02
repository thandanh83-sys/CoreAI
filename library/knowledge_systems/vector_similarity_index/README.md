# Vector Similarity Index

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

In-memory vector index cho cosine, dot-product hoặc Euclidean ranking.

## Phạm vi và cách dùng

API upsert/addMany/search/remove/clear/stats; caller cung cấp vector và metadata.

## Liên kết và tích hợp

Không sinh embedding, tokenize text, persist database hoặc gọi network.

## Trạng thái và nguyên tắc vận hành

Embedding model/version phải do host quản lý riêng.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
