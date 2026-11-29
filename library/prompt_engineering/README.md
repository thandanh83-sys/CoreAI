# Prompt Engineering

Hợp đồng prompt, kiểm tra prompt và bridge cho đánh giá chất lượng.

## Component hiện có
- `agent-contract-builder` — Builds provider-neutral agent message contracts that isolate untrusted input and validates structured JSON outputs against a declared schema.
- `prompt-linter-agent` — A CoreAI-native agent facade over the local Prompt Linter. It classifies prompts, prepares evaluation contracts, validates supplied reports, and calculates scores without calling model providers.
- `prompt-linter-core` — Provider-independent Python components for prompt classification, rubric selection, error taxonomy, structured report validation, and weighted scoring. A separate CoreAI agent facade invokes this package through the local Python runtime adapter.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
