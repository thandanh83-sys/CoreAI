# Experimental

Khu vực thử nghiệm cô lập. Chưa có component active; mọi thử nghiệm phải có manifest tắt mặc định cho tới khi qua review.

## Component hiện có
- Chưa có component đã đăng ký trong nhóm này.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
- Ghi rõ giả thuyết, giới hạn, dữ liệu thử nghiệm và tiêu chí loại bỏ; `enabled` phải là `false` trước khi được review.
