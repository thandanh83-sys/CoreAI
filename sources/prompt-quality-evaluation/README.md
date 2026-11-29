<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Prompt Quality Evaluation — Source Snapshot

<p align="center"><em>Tư liệu nguồn từ Prompt; phần chuyển hóa nằm trong thư viện OpenMind.</em></p>

## Provenance

- Upstream: [thandanh83-sys/Prompt](https://github.com/thandanh83-sys/Prompt)
- Branch được review: `main`
- Source commit: `b7d73c10b95bd5359ace43fb0f4505da8e114cc5`
- Scope: 6 file chọn lọc gồm backend source, rule/validation xác định, requirements và test nguồn.
- License: **chưa xác minh** từ metadata đã kiểm tra; không suy đoán quyền tái phân phối.

## Nội dung snapshot

- `rules_v38.py` — task classification, technique detection, rubric và rewrite contract.
- `error_rules.py` — error taxonomy, severity và correction hint.
- `validator.py` — report validation, evidence check và weighted scoring.
- `main.py` — chỉ giữ để nghiên cứu; provider/backend/database integration không được kích hoạt.
- `requirements.txt` — dependency khai báo của nguồn, không được OpenMind tự cài.
- `tests/test_validator.py` — test tham khảo từ upstream.

## Phần đã chuyển hóa

Bản triển khai độc lập provider được duy trì tại [`library/prompt_engineering/prompt_linter/`](../../library/prompt_engineering/prompt_linter/README.md). Backend gốc không được import hoặc execute. Xem [Prompt Quality Source Review](../../docs/PROMPT_QUALITY_SOURCE_REVIEW.md).

**Tên thư mục mô tả năng lực đang nghiên cứu; identity upstream vẫn là Prompt.**

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
