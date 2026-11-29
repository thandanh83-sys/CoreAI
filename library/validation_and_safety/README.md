# Validation And Safety

Kiểm tra evidence, schema, tính toàn vẹn dữ liệu và request policy.

## Component hiện có
- `dataset-integrity-validator` — Read-only validation of index/detail record consistency, missing fields, duplicate IDs, orphan details and unresolved detail references.
- `evidence-tone-validator` — Checks literal quote presence and caller-configured tone or generic-praise phrases; it does not detect all hallucinations or establish factual truth.
- `few-shot-alignment-validator` — Preflights few-shot extraction examples by checking that each labeled extraction can be grounded to its own source text.
- `platform-request-validator` — Validates the shared CoreAI request envelope, bounded input payloads and authenticated actor binding before routing.
- `source-span-aligner` — Aligns extracted phrases to source text with exact Unicode-aware matching and bounded ordered-token fallback, returning half-open character and token intervals.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
