# Library

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Thư viện implementation chính của OpenMind; component được phát hiện qua manifest và registry.

## Phạm vi và cách dùng

Các miền gồm foundation models, agent systems, capabilities, knowledge, memory, reasoning, ML, governance, validation, adapters và automation.

## Liên kết và tích hợp

OM-0: `foundation_models/`; orchestration: `agent_systems/generative_runtime/`; self-host assistant: `agent_systems/local_assistant_loop/`; speech: `data_and_model_adapters/local_speech_runtime/`; memory: `memory_systems/unified_memory/`.

## External training backends

training-backends.json phân loại upstream backends; training_backend_adapter.py kiểm tra pipeline contract, vai trò backend, tương thích OM-0 và trạng thái checkout submodule. Module không tự chạy code upstream. Xem docs/OPENMIND_TRAINING_INTEGRATION.md.

## Trạng thái và nguyên tắc vận hành

Manifest không chứng minh production readiness. Source snapshots không được tự import/chạy; Python/GDScript không tự chạy trong Node ESM loader.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
