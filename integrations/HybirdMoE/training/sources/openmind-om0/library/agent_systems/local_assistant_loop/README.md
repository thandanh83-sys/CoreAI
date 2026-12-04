# Local Assistant Loop

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Local assistant loop nối native OM-0 generation, local STT/TTS adapters và scoped UnifiedMemory.

## Phạm vi và cách dùng

Text flow: validate identity/scope → lexical memory recall → injected generation → persist exchange. Voice flow thêm host-resolved audio asset, whisper.cpp transcription và Piper synthesis.

## Liên kết và tích hợp

`scopeId`/`actorId` phải lấy từ authenticated host principal. Audio chỉ đi qua asset store tenant-scoped; không nhận arbitrary path.

## Trạng thái và nguyên tắc vận hành

Memory adapter hiện lexical, không vector/semantic. Loop không thực thi tool hoặc tự approve plan.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
