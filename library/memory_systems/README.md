# Memory Systems

Bộ nhớ hội thoại/tác vụ, lưu trạng thái có phiên bản và archive kinh nghiệm.

## Component hiện có
- `bounded-task-memory` — A bounded local outcome log for agent task IDs and status metadata, persisted through VersionedStateStore without retaining prompts or secrets.
- `conversation-context-memory` — Bounded in-memory conversational reference tracking that stores entity IDs and intent metadata, not raw user messages or generated answers.
- `experience-archive` — Stores bounded, scope-filtered execution metadata, compact step traces, evaluation outcomes and opaque artifact references through VersionedStateStore; rejects raw prompts, inputs, outputs and free-form error text.
- `grid-memory` — Stores and validates locally discovered grid cells per map, with bounded reveal radius and portable snapshots for persistence.
- `unified-memory` — A scoped provenance-backed fact ledger with exact-field queries and append-only retraction/supersession events; no embeddings or distributed synchronization.
- `versioned-state-store` — Local JSON state persistence with schema versioning, validation, temporary writes and backup recovery.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
