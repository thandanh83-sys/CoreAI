# Oidc Auth Adapter Template

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Adapter xác thực bearer JWT qua OIDC issuer/JWKS đã cấu hình.

## Phạm vi và cách dùng

Kiểm tra chữ ký và claims được hỗ trợ; không tin forwarded identity headers. Adapter không tạo IdP tenant/client.

## Liên kết và tích hợp

Cần cấu hình issuer, audience, JWKS URL và tenant claim từ IdP thực tế.

## Trạng thái và nguyên tắc vận hành

Plan approval chỉ được chấp nhận khi verifier HTTPS xác thực exact plan digest và tiêu thụ approval một lần; thiếu verifier thì execution bị từ chối.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
