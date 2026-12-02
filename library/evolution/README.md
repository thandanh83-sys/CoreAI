# Evolution

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Components đánh giá baseline/candidate và đề xuất cải tiến dựa trên evidence.

## Phạm vi và cách dùng

Evolution Engine so benchmark reports; Skill Forge phát hiện pattern lặp lại trong archive đã được duyệt.

## Liên kết và tích hợp

Host sandbox candidate và sở hữu filesystem/network/Git operations.

## Trạng thái và nguyên tắc vận hành

Không sinh/ghi code, commit, tạo PR, merge hoặc deploy tự động.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
