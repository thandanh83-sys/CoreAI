<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Validation & Safety

<p align="center"><em>Kiểm tra contract, evidence và ranh giới dữ liệu trước khi tích hợp.</em></p>

## Thành phần

- `dataset-integrity-validator` — kiểm tra consistency giữa index/detail, field thiếu, ID trùng và reference chưa giải quyết.
- `evidence-tone-validator` — kiểm tra literal quote và tone phrase được cấu hình; không phải hallucination detector tổng quát.
- `few-shot-alignment-validator` — kiểm tra extraction mẫu có thể grounding trong source text.
- `platform-request-validator` — validate request envelope và gắn actor với principal đã xác thực bên ngoài.
- `source-span-aligner` — căn cụm trích xuất với source text và trả interval nửa mở có giới hạn.

Kết quả validation cần giữ evidence và giải thích lỗi. Structural check thành công **không chứng minh sự thật** của mọi claim.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
