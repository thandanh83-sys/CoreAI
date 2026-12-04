# Configs

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Các profile cấu hình mẫu cho môi trường, provider, storage, agent runtime, retrieval, tool policy, security và observability.

## Phạm vi và cách dùng

INI mẫu mô tả ý định; không tự động được runtime nạp toàn bộ và không cấp quyền thực thi.

## Liên kết và tích hợp

Profile chi tiết: `platform/`; schema: `../schemas/`; validator: `../scripts/validate-platform-config.py` và `../scripts/validate-config-bundle.py`.

## Trạng thái và nguyên tắc vận hành

Mặc định deny/disabled khi provider, credential, adapter hoặc policy chưa được host cấu hình.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
