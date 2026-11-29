# Data And Model Adapters

Các adapter dữ liệu/mô hình độc lập provider, được host inject.

## Component hiện có
- `model-provider-router` — Selects a caller-injected model provider adapter using explicit operation, model, capability, preference and exclusion constraints.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
