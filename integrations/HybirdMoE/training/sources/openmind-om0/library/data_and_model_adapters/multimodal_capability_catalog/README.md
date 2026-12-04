# Multimodal Capability Catalog

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Catalog metadata được giữ lại làm tài liệu tham chiếu; không phải danh sách năng lực sản phẩm đã bật.

## Phạm vi hiện tại

Audio, image, video, OCR dựa trên ảnh và computer-use dựa trên screenshot đang **FROZEN**. Các capability này không được đăng ký provider, không được invoke và không được quảng bá là sẵn sàng. Các capability văn bản còn lại cũng chỉ hoạt động khi có implementation và kiểm thử riêng.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
