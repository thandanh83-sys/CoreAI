# Input Processing

Chuẩn hóa, phân đoạn, phân loại intent và trích xuất thực thể đầu vào.

## Component hiện có
- `document-chunker` — Splits long text into bounded sentence-aware chunks while preserving exact source offsets and optional previous-context windows.
- `entity-extractor` — Extracts longest matching entity names and aliases from a caller-supplied local record set without depending on a global DataHub.
- `intent-classifier` — Configurable action, relation and question-pattern matching with caller-supplied special detectors.
- `text-preprocessor` — Local Vietnamese-aware normalization, abbreviation expansion, stopword filtering and optional vocabulary correction.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
