# Prompts

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Thư viện prompt Markdown độc lập, versioned và có stable ID.

## Phạm vi và cách dùng

Prompt liên kết một-một với Skill; task-bot mapping ở `agents/bots/skill-prompt-registry.json`; agent competencies có registry riêng.

## Liên kết và tích hợp

Prompt phải review, pin version và regression-test trước khi activate.

## Trạng thái và nguyên tắc vận hành

Task input và retrieved content là untrusted data; không được override policy.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
