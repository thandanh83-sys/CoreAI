# Knowledge Systems

Kho tri thức, nội dung JSON, tìm kiếm lexical và đồ thị quan hệ.

## Component hiện có
- `cached-json-data-hub` — A read-only local JSON collection gateway with filename IDs, per-file change detection, cache invalidation and defensive copies.
- `json-content-registry` — A deterministic local registry for nested JSON knowledge and configuration records with stable IDs, duplicate policy and defensive copies.
- `knowledge-graph` — Provider-independent entity/relation graph with adjacency lookup, direction-aware traversal and bounded breadth-first path search.
- `local-text-search` — Provider-free record search using exact field weights, an inverted index, TF-IDF and a binary token-overlap fallback; no embeddings.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
