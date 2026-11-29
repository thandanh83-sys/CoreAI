<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Prompt Engineering

<p align="center"><em>Hợp đồng thông điệp và kiểm tra chất lượng prompt, tách khỏi model runtime.</em></p>

## Thành phần

- `agent-contract-builder` — dựng message contract trung lập provider và validate JSON output có cấu trúc.
- `prompt-linter-agent` — facade agent cho phân loại prompt, chuẩn bị evaluation contract và validate report được cung cấp.
- `prompt-linter-core` — rule Python xác định cho classification, rubric, error taxonomy, report validation và weighted scoring.

Linter có thể chuẩn bị evaluation contract; nó **không tự sinh evaluation report**. Đánh giá dựa trên model cần một reasoning system riêng đã triển khai và review.

*Prompt là hợp đồng ngôn ngữ, không phải phép màu.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
