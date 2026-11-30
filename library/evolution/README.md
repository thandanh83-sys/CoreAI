<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Evolution Components

<p align="center"><em>Đánh giá bằng chứng và chuẩn bị đề xuất — không tự sửa hay phát hành code.</em></p>

## Thành phần

- `evolution_engine/` — so sánh baseline/candidate benchmark report do host chạy, phát hiện regression và đánh dấu candidate không suy giảm để con người review.
- `skill_forge/` — tìm chuỗi capability lặp lại trong archive đã được evaluator chấp thuận và xuất đề xuất không thực thi kèm provenance.

## Ranh giới an toàn

Không có source generation, repository write, Git commit, pull request creation hay auto-merge. Proposal không phải deployment authorization.

Host phải sandbox việc chạy candidate, kiểm soát filesystem/network và gắn scope với identity đã xác thực.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
