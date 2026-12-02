# Agents

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Danh mục task bot và tài nguyên agent; chín bot profile được khai báo trong `agents/bots/registry.json` và được UnifiedBotRuntime quản lý.

## Phạm vi và cách dùng

Registry chỉ mô tả identity, mission và capability. Skill/Prompt là tài nguyên riêng. READY chỉ nói handler có thể nhận task; không chứng minh mọi adapter hoặc tool đã được cài.

## Liên kết và tích hợp

Runtime: `library/agent_systems/unified_bot_runtime/`; map Skill/Prompt: `agents/bots/skill-prompt-registry.json`; kiến trúc: `docs/OPENMIND_UNIFIED_RUNTIME_HLD.md`.

## Trạng thái và nguyên tắc vận hành

Tool side effect, shell, repository write và external integration phải qua host authorization, sandbox và approval.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
