# Generative Runtime

> OpenMind · One intelligence core, one model, many tools.

## Tổng quan

Composition root và public entrypoint của một AI OpenMind thống nhất.

## Phạm vi và cách dùng

`createOpenMindGenerativeRuntime()` kết hợp một `OpenMindMaster`, một `GenerativeConversation`, một `GenerativeAI` service và một native OM-0 provider. Agent/bot/skill/expert registries chỉ cung cấp metadata, dữ liệu hoặc capability handlers; chúng không phải các AI độc lập và không được tự tạo model clients.

Canonical runtime không dùng Master Council, secondary Masters, bot-to-bot collaboration, model ensemble hoặc external AI fallback. Legacy property `masterCouncil` giữ lại vì tương thích nhưng chứa đúng một `OpenMindMaster`.

## Liên kết và tích hợp

`handle()` là canonical ingress; `handlePlatformRequest()` là compatibility alias. `reply` và `plan` không tự cấp quyền side effect; `execute` cần approval của host được xác minh trên exact plan digest.

## Trạng thái và nguyên tắc vận hành

Một model/provider duy nhất không đồng nghĩa model đã đủ mạnh. OM-0 hiện cần checkpoint được huấn luyện và benchmark; vision chưa hoàn chỉnh, speech adapters riêng không thuộc mục tiêu strict single-model. Xem `docs/SINGLE_INTELLIGENCE_ARCHITECTURE.md`, `docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md` và `deploy/README.md`.

## Kiểm tra

Từ repository root:

```bash
npm --prefix library test
```

Unit tests kiểm tra code; chúng không chứng minh chất lượng mô hình, dữ liệu huấn luyện, offline operation hoặc deployment trên máy đích.
