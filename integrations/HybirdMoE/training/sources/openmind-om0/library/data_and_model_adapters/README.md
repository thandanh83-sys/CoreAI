# Data And Model Adapters

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Adapters cho model provider, media capability và pipeline do host inject.

## Phạm vi và cách dùng

ModelProviderRouter chọn provider đã đăng ký; MediaCapabilityRouter xử lý asset reference tenant-scoped; local speech adapter dùng whisper.cpp/Piper; Transformers.js adapter cần runtime/weights host cài.

## Liên kết và tích hợp

Health probe kiểm tra reachability/configured model riêng biệt với model quality.

## Trạng thái và nguyên tắc vận hành

Không có provider, credential, model weights hoặc speech binary nào được tải/kích hoạt ngầm.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
