# Capability Fusion Lab

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Phòng thí nghiệm sinh và đánh giá giả thuyết kết hợp component, agent, bot, platform và proxy ở mức metadata.

## Phạm vi và cách dùng

`analyze.mjs` kiểm tra ma trận; `candidate-generator.mjs` tạo candidate; test kiểm tra logic sinh và tham chiếu. Không kích hoạt model, bot, mạng hay external write.

## Liên kết và tích hợp

Ma trận và báo cáo nằm trong cùng thư mục; component production tương ứng vẫn ở `library/`.

## Trạng thái và nguyên tắc vận hành

READY_FOR_REVIEW là trạng thái xem xét tĩnh, không phải runnable. Cần contract, integration tests và governance trước khi promotion.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
