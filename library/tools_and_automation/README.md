# Tools And Automation

Scheduler và công cụ automation có hợp đồng rõ.

## Component hiện có
- `sequence-scheduler` — Runs ordered asynchronous steps with configurable delays, cancellation signals and stale-run protection.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
