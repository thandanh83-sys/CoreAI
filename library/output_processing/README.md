<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Output Processing

<p align="center"><em>Chuẩn hóa kết quả nhưng vẫn giữ bằng chứng và provenance.</em></p>

## Thành phần

- `extraction-pass-merger` — gộp extraction pass theo thứ tự bằng source span nửa mở; pass trước được ưu tiên khi overlap, record thiếu grounding vẫn được giữ.
- `response-normalizer` — chuẩn hóa output thành envelope `answer/detail/source/meta`, không render HTML.

Giữ nguyên source span và provenance. Normalizer không được biến dữ liệu thiếu thành một khẳng định chắc chắn.

**Định dạng nhất quán không đồng nghĩa nội dung đã được xác minh.**

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
