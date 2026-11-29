# Reasoning And Decision

Đánh giá mục tiêu, trạng thái và lựa chọn dựa trên luật/metric.

## Component hiện có
- `objective-evaluator` — Evaluates declarative objectives and reports required progress, completion state and unresolved conditions through local resolver contracts.
- `state-assessment-engine` — Derives categorical state assessments from configurable bounded metrics using normalized weighted aggregation and threshold bands.
- `utility-engine` — Provider-independent utility scoring, goal ranking, bounded metric dynamics, action effects and capped elapsed-time calculations.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
