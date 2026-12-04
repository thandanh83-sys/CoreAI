# Knowledge Systems

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Local knowledge stores và retrieval: cached JSON hub, JSON content registry, graph, lexical search và vector similarity index.

## Phạm vi và cách dùng

Lexical search dùng token/field weighting; vector index nhận embedding do caller cung cấp; graph lưu quan hệ tường minh.

## Liên kết và tích hợp

Không gọi lexical search là semantic RAG hoặc vector DB bền vững.

## Trạng thái và nguyên tắc vận hành

Provenance và scope cần được giữ xuyên suốt retrieval.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
