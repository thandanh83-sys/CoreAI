# Vector Similarity Index

<p align="center"><em>Truy xuất theo hình học vector, không tự sinh embedding</em></p>

Một chỉ mục vector nhỏ, chạy trong bộ nhớ, hỗ trợ cosine similarity, dot product và Euclidean distance.

## API

- `new VectorSimilarityIndex({ dimension, metric })`
- `upsert({ id, vector, metadata })`
- `addMany(records)`
- `search(queryVector, { limit, filter })`
- `remove(id)`, `clear()`, `stats()`

## Ranh giới

Embedding phải do caller cung cấp từ một mô hình/encoder được quản lý riêng. Module này không tải model, token hóa văn bản, tạo embedding, truy cập database hoặc gọi network. Dùng nó với embedding vectors đã được tạo và version hóa; không gọi cosine similarity là một model embedding.
