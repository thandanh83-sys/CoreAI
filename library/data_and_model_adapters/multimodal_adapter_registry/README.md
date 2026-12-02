# Multimodal Adapter Registry

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Registry kết nối opaque media asset references tới handlers do host đăng ký.

## Phạm vi và cách dùng

Image/audio/video/PDF/document cần handler tương ứng; host store resolve asset theo tenant, kiểm media type, size và hash.

## Liên kết và tích hợp

Thiếu handler hoặc authorization thì fail closed. Transformers.js ASR/TTS chỉ hoạt động khi host cài runtime và đăng ký adapter.

## Trạng thái và nguyên tắc vận hành

Asset reference hợp lệ không chứng minh modality đã hỗ trợ.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
