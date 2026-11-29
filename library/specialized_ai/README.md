# Specialized Ai

Các năng lực chuyên biệt theo miền với phạm vi và giới hạn rõ ràng.

## Component hiện có
- `game-content-role-catalog` — Metadata-only blueprints for the 12 task roles declared by the source AI Content Studio; these are not autonomous agents or model implementations.
- `game-content-validator` — Deterministic validation for Plants-vs.-Zombies-style Plant, Zombie and Level JSON content, including cross-references.
- `vietnamese-poetry-surface-analyzer` — Extracts line context and orthographic thanh Bằng/Trắc counts from Vietnamese text using transparent heuristics; not a meter, rhyme or semantic reasoning model.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
