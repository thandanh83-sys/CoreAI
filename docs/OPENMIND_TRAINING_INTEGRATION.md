# Tích hợp hệ sinh thái huấn luyện vào OpenMind

## Mục tiêu
OpenMind sử dụng các upstream training framework như backend chuyên biệt, không trộn toàn bộ mã nguồn và dependency của chúng vào runtime Node.js/ESM. Registry chung phân loại xử lý dữ liệu, pre-training, post-training, distributed runtime và evaluation.

## Luồng huấn luyện chuẩn
Dataset nguồn có giấy phép -> Dolma / DataTrove / LLM360 data-prep -> dataset đã lọc + manifest nguồn gốc + train/validation split -> OLMo-core / Nanotron / LLM360 / GPT-NeoX / Megatron-LM -> checkpoint + tokenizer/config + optimizer state + metrics -> TRL (khi phù hợp) -> model-specific conversion/serving adapter -> ModelProviderRouter -> OpenMind agent systems, capabilities, memory and clients.

OM-0 native vẫn là nhánh riêng: corpus được duyệt -> byte tokenizer openmind-byte-v1 -> openmind-om0-byte -> checkpoint openmind-om0-v1 -> native OM-0 worker. Không gán checkpoint bên ngoài cho OM-0.

## Vai trò backend
| Vai trò | Backend | Công dụng |
|---|---|---|
| Data preparation | Dolma, DataTrove, Amber Data Prep, CrystalCoder Data Prep | Lọc, chuẩn hóa corpus; giữ manifest và provenance |
| Pre-training | OLMo-core, Nanotron, Amber Train, CrystalCoder Train, GPT-NeoX, Megatron-LM | Huấn luyện theo kiến trúc/config tương ứng |
| Post-training | TRL | SFT/preference optimization khi model được hỗ trợ |
| Distributed runtime | Accelerate | Khởi chạy/điều phối thiết bị; không phải trainer độc lập |
| Evaluation/analysis | Analysis360 | Hiện chỉ là external reference, chưa pin submodule |
| Native baseline | OM-0 | Huấn luyện byte-level riêng của OpenMind |

## Kết nối toàn hệ thống
- Foundation Models: giữ OM-0 và Hybrid MoE; dùng registry backend độc lập để chọn training stack theo model family.
- Data & Model Adapters: chỉ nhận model sau khi có adapter inference cụ thể. ModelProviderRouter chọn adapter do host inject; không tự đổi checkpoint thành endpoint.
- Agent Systems / Capabilities: tiếp tục gọi generative runtime qua router; không phụ thuộc framework huấn luyện cụ thể.
- AI Systems: giữ training deterministic/algorithmic riêng; không nhầm curriculum hoặc batch evaluator với fine-tuning neural weights.
- Knowledge / Memory: memory không tự động trở thành training corpus. Export phải có scope, consent, provenance, redaction và review.
- Governance: dataset phải có nguồn, license, mục đích, split và trạng thái review; không train trên dữ liệu chưa duyệt.
- Evaluation / Evolution: so sánh baseline/candidate trên holdout độc lập; không tự promote checkpoint hay thay model production.

## Registry và kiểm tra
Registry máy đọc: library/foundation_models/training-backends.json.
CLI:
```bash
python library/foundation_models/training_backend_adapter.py status --repo-root .
python -m unittest discover -s library/foundation_models/tests -p 'test_training_backend_adapter.py'
```
Pipeline JSON tối thiểu có schema_version, data_backend, pretraining_backend, model, dataset, output_dir. Dataset cần provenance_reviewed=true, nguồn và license. Ví dụ ở configs/training/olmo-smoke.json.

Lệnh validate chỉ kiểm tra contract và trạng thái submodule; không tải dataset, cài dependency, chạy training hoặc thay checkpoint. Upstream repos có dependency, quyền truy cập và yêu cầu phần cứng khác nhau.

## Giới hạn tương thích
- Training source code không phải pretrained weights.
- Checkpoint format, tokenizer, architecture và optimizer state khác nhau theo backend.
- OM-0 byte tokenizer có vocabulary riêng; không nạp thẳng checkpoint Qwen, Llama, OLMo, Amber hoặc GPT-NeoX.
- Model ngoài chỉ vào runtime sau khi có conversion/serving adapter, smoke test, safety test và benchmark.
- Submodule cần khởi tạo trên máy bằng git submodule update --init --recursive sources/ai-ecosystem/training.
- Không đưa checkpoint lớn, raw corpora, secrets hoặc dữ liệu cá nhân vào Git.

## Trình tự triển khai
1. Chọn một stack pre-training duy nhất cho model đầu tiên; không cài mọi framework cùng lúc.
2. Chọn dataset subset nhỏ có license/provenance rõ ràng; tách train/validation/test.
3. Chạy smoke test trên phần cứng thực tế; lưu config, source commit, dataset fingerprint, tokenizer ID và checkpoint metadata.
4. Tích hợp checkpoint qua native worker; giữ các backend nghiên cứu tách khỏi canonical runtime.
5. Benchmark chất lượng, độ trễ, bộ nhớ, robustness và regressions trước khi thay model mặc định.
