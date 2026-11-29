# Output Processing

Chuẩn hóa, căn chỉnh và hợp nhất dữ liệu kết quả.

## Component hiện có
- `extraction-pass-merger` — Merges ordered extraction passes using half-open source spans; earlier passes win on overlap while ungrounded records are preserved.
- `response-normalizer` — Normalizes agent outputs into a stable answer/detail/source/meta envelope without rendering HTML or assuming model output.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
