# Utility Engine

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Utility engine chấm điểm và xếp hạng action bằng threshold/weights do caller cấu hình.

## Phạm vi và cách dùng

Hỗ trợ stable tie-break, time decay, bounded state changes, numeric effects và offline elapsed-time cap.

## Liên kết và tích hợp

Caller quyết định ý nghĩa và thực thi action.

## Trạng thái và nguyên tắc vận hành

Không gọi provider hoặc network.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
