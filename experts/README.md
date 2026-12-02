# Experts

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Registry discovery cho domain experts dùng chung; Expert là handler domain-scoped, không phải task orchestrator.

## Phạm vi và cách dùng

`registry.json` là index; contract ở `library/expert_systems/`; adapter văn học Việt ở `library/expert_systems/vietnamese_literature.js`.

## Liên kết và tích hợp

Agent tham chiếu expert bằng ID thay vì sao chép logic.

## Trạng thái và nguyên tắc vận hành

Chỉ đăng ký expert khi có handler thật, dependency readiness và test.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
