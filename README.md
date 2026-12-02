# OpenMind

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

OpenMind là hệ sinh thái AI dạng module, gồm foundation model, provider routing, agent/bot orchestration, capabilities, knowledge, memory, multimodal adapters và governance.

## Phạm vi và cách dùng

GitHub Pages chỉ phục vụ giao diện tĩnh; chat thật cần backend được triển khai. Self-host guide mô tả OM-0, speech và memory nhưng không đồng nghĩa máy đã cài hoặc inference đã đạt chất lượng production.

## Liên kết và tích hợp

Điểm vào: `docs/README.md`, `REPOSITORY_STRUCTURE.md`, `docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md`, `docs/SELF_HOSTED_ASSISTANT_SETUP.md`, `deploy/README.md`.

## Trạng thái và nguyên tắc vận hành

OM-0 là mô hình byte-level khởi tạo ngẫu nhiên, cần huấn luyện cục bộ. Không mô tả nó như pretrained 7B. Memory hiện dùng UnifiedMemory; assistant adapter truy hồi lexical, không phải vector semantic.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
