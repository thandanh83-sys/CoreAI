# Multimodal Adapter Registry

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Trạng thái

**FROZEN — NOT IN SCOPE**

Registry này chỉ được giữ lại làm tham chiếu. Trong phạm vi hiện tại, không bật hoặc đăng ký handler cho audio, image hay video; không cài Transformers.js media pipeline; không tạo route inference modality. Asset reference hợp lệ không đồng nghĩa modality được hỗ trợ.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
