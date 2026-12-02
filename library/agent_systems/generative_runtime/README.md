# Generative Runtime

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Composition root và public entrypoint của Generative AI Runtime.

## Phạm vi và cách dùng

`createOpenMindGenerativeRuntime()` kết hợp authenticated ingress, Master Council, AgentRegistry, GenerativeAI, ModelProviderRouter, UnifiedBotRuntime, knowledge, media routing, governance và HostAgent.

## Liên kết và tích hợp

`handle()` là canonical ingress; `handlePlatformRequest()` là compatibility alias. `reply`/`plan` không side effect; `execute` cần approval host xác minh trên exact plan digest.

## Trạng thái và nguyên tắc vận hành

Readiness probe không chứng minh chất lượng model hoặc security của extension bên ngoài. Xem `docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md` và `deploy/README.md`.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
