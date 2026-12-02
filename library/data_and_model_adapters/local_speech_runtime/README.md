# Local Speech Runtime

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Adapter speech local opt-in: whisper.cpp cho STT và Piper cho TTS.

## Phạm vi và cách dùng

Host cài binary/model, cung cấp absolute paths; adapter chạy không shell, giới hạn bytes/time/output và dọn temporary files.

## Liên kết và tích hợp

Đăng ký qua MediaCapabilityRouter và asset flow authenticated tenant-scoped. UI phải yêu cầu thao tác record/submit rõ ràng.

## Trạng thái và nguyên tắc vận hành

Không wake-word detection, không tự tải voice model, chưa ready đến khi end-to-end audio test.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
