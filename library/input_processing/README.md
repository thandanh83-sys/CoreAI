<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Input Processing

<p align="center"><em>Chuyển đầu vào thô thành tín hiệu có cấu trúc và giới hạn.</em></p>

## Thành phần

- `document-chunker` — chia văn bản dài theo câu và giữ source offset.
- `entity-extractor` — khớp tên/alias từ local record do caller cung cấp.
- `intent-classifier` — áp dụng rule cho action, relation và question pattern.
- `text-preprocessor` — chuẩn hóa tiếng Việt cục bộ, mở rộng viết tắt, lọc stopword và sửa từ vựng tùy chọn.

Đây là các component xử lý cục bộ. Output là tín hiệu cho hệ thống phía sau, **không phải bằng chứng** về intent hay độ đúng của sự kiện.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
