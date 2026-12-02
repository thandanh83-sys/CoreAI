# Multimodal Capability Catalog

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Catalog task-level cho vision, OCR, image generation, code, math, retrieval, speech, video và computer use.

## Phạm vi và cách dùng

Catalog là metadata/discovery; chỉ provider đăng ký tường minh mới callable.

## Liên kết và tích hợp

Dùng cùng MultimodalAdapterRegistry cho bytes/asset mediation và ModelProviderRouter cho text model.

## Trạng thái và nguyên tắc vận hành

Computer-use output là đề xuất; cần approval và host controls. Không suy availability từ model name.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
