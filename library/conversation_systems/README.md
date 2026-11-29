# Conversation Systems

Quản lý luật hội thoại, tương tác và câu hỏi có cấu trúc.

## Component hiện có
- `contemplative-question-engine` — Builds a small set of text-grounded follow-up questions from supplied structural signals and optional caller-owned prompt dimensions.
- `dialogue-rule-engine` — Selects pre-authored dialogue and evaluates interaction gates using explicit flags, knowledge records and context conditions.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
