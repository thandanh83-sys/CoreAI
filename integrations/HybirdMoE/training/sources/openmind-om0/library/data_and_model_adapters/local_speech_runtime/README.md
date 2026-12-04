# Local Speech Runtime

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Trạng thái

**FROZEN — NOT IN SCOPE**

Adapter whisper.cpp/Piper được giữ lại làm mã nguồn tham chiếu. Không cài binary/model, không đăng ký qua MediaCapabilityRouter, không expose API hoặc luồng ghi âm/phát giọng nói trong phạm vi hiện tại. Runtime sản phẩm đang text-only.

Chỉ xem xét mở lại bằng một quyết định phạm vi và kiến trúc riêng; không được coi việc adapter tồn tại trong repository là bằng chứng audio đã được hỗ trợ.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
