# Unclassified

Khu tạm phân loại. Hiện không có component active; chuyển module sang category chuyên biệt trước khi bật registry.

## Component hiện có
- Chưa có component đã đăng ký trong nhóm này.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
- Không giữ component active trong nhóm này; phân loại theo chức năng trước khi bật.
