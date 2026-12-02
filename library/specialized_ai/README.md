# Specialized Ai

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Các AI modules hẹp theo domain, có giới hạn đo lường rõ.

## Phạm vi và cách dùng

Gồm game content role metadata catalog, game content validator và Vietnamese poetry surface analyzer.

## Liên kết và tích hợp

Role descriptor không phải autonomous agent; poetry surface heuristic không phải semantic interpretation.

## Trạng thái và nguyên tắc vận hành

Đọc contract từng module trước khi tích hợp.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
