# Governance

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Local policy components: scope router, safety invariant checker và audit logger.

## Phạm vi và cách dùng

Dùng để kiểm tra scope/principal/intent/capability, preflight bounds/approval metadata và ghi metadata journal.

## Liên kết và tích hợp

Host vẫn phải authenticate caller, bind scope, verify approval và bảo vệ audit storage.

## Trạng thái và nguyên tắc vận hành

Hash chain không thay chữ ký số hoặc distributed immutable ledger.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
