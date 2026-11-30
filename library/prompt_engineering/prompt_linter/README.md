<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Prompt Linter Core

<p align="center"><em>Bộ công cụ Python xác định để phân loại và đánh giá cấu trúc prompt.</em></p>

Package độc lập provider, được chọn lọc và chuyển hóa từ repository Prompt.

## Khả năng

- Phân loại task prompt và phát hiện technique.
- Cấu hình rubric chung và rubric theo technique.
- Error taxonomy có evidence requirement và gợi ý sửa.
- Validate evaluation report có cấu trúc.
- Weighted scoring dùng Decimal, làm tròn một chữ số thập phân.
- Contract rewrite theo thứ tự 11 section.

## Ranh giới runtime

Đây là code cục bộ xác định. Package không gọi provider, không cần API key, database hosted hoặc tải model khi chạy. Classification/rubric selection có thể dùng trực tiếp; scoring cần report do hệ thống đánh giá riêng cung cấp.

Facade agent gọi package qua `python-runtime-adapter` bằng JSON stdin/stdout. `prepareEvaluation` chỉ chuẩn bị instruction, không sinh report.

## Đối chiếu nguồn

| Ý tưởng nguồn | Vị trí OpenMind |
|---|---|
| `rules_v38.py` | `rules_v38.py` |
| `error_rules.py` | `error_rules.py` |
| `validator.py` | `validator.py` |
| API orchestration | Không import/không kích hoạt |
| FastAPI/admin UI/database | Không import/không kích hoạt |

Chạy test:

```bash
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```

Snapshot nguồn được giữ riêng tại [`sources/prompt-quality-evaluation/`](../../../sources/prompt-quality-evaluation/README.md).

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
