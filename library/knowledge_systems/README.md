<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Knowledge Systems

<p align="center"><em>Lưu trữ và truy xuất record cục bộ theo cấu trúc có thể kiểm tra.</em></p>

## Thành phần

- `cached-json-data-hub` — collection JSON dạng file, chỉ đọc, phát hiện thay đổi và trả defensive copy.
- `json-content-registry` — registry JSON lồng nhau với stable ID và duplicate policy.
- `knowledge-graph` — graph entity/relation tường minh với traversal có giới hạn.
- `local-text-search` — lexical search dùng field weight, inverted index và TF-IDF; không dùng embedding.
- `vector-similarity-index` — in-memory vector ranking theo cosine, dot product hoặc Euclidean; caller phải cung cấp embedding.

Giữ provenance gắn với record. Không gọi lexical retrieval là vector search, cũng không gọi relation graph tường minh là semantic graph tự suy luận. Vector index hiện không có embedder hoặc vector database bền vững.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
