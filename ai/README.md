# Ai

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Điểm điều hướng trung tâm cho Agent, Bot, Skill, Prompt, Expert, AI systems, knowledge và runtime.

## Phạm vi và cách dùng

`registry.json` là index liên kết tới registry có thẩm quyền; không chứa thay thế cho implementation hoặc quyền runtime.

## Liên kết và tích hợp

Cấu trúc chuẩn: `REPOSITORY_STRUCTURE.md`; runtime: `library/agent_systems/generative_runtime/`; component: `library/`.

## Trạng thái và nguyên tắc vận hành

Không suy readiness từ tên registry, catalog hoặc blueprint.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
