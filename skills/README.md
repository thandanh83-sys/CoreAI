# Skills

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Thư viện Skill Markdown độc lập, versioned, mô tả quy trình và acceptance criteria.

## Phạm vi và cách dùng

Skill không phải prompt, executable code hoặc permission grant; mapping task bots ở `agents/bots/skill-prompt-registry.json`.

## Liên kết và tích hợp

Non-bot Agent mapping ở registered agent competency training registry.

## Trạng thái và nguyên tắc vận hành

Training resources cần review/evaluation trước khi dùng.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
