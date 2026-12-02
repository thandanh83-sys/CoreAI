<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Thư viện thành phần

<p align="center"><em>Ý tưởng chỉ trở thành năng lực khi có trách nhiệm, hợp đồng và kiểm thử.</em></p>

`library/` là phần lõi được registry nhận diện của OpenMind. Mỗi component cần có danh tính, phạm vi trách nhiệm, entrypoint và cách kiểm tra rõ ràng. Đây là nơi lưu phần đã được chuyển hóa từ nghiên cứu — **không phải kho chứa mọi thứ từng được tìm thấy**.

## Registry hoạt động thế nào

Registry đọc manifest `component.json` trong cây `library/` và chỉ phát hiện mục được bật.

- Registry component: `core_systems/component_registry.js`.
- Agent registry: `agent_systems/registry.js`.
- Manifest schema: `component.schema.json`.
- Hướng dẫn: [Thêm component](../docs/ADDING_COMPONENTS.md).

Việc phát hiện manifest không tự chứng nhận production-ready. Cần xem mã nguồn, contract, test, dependency và CI.

## Các miền năng lực

| Thư mục | Trách nhiệm |
|---|---|
| `machine_learning/` | Bayesian, KNN, decision tree, clustering, recommender và reinforcement learning |
| `foundation_models/` | Mô hình ngôn ngữ native OM-0, dữ liệu teacher cục bộ, quy trình huấn luyện và test |
| `input_processing/` | Chuẩn hóa, phân đoạn, nhận diện intent và thực thể |
| `knowledge_systems/` | JSON registry, cache, lexical/vector search và graph |
| `memory_systems/` | Task memory, context, state và experience archive |
| `reasoning_and_decision/` | Đánh giá mục tiêu, metric và lựa chọn theo luật |
| `agent_systems/` | Agent facade, planner, dispatch và workflow |
| `conversation_systems/` | Luật hội thoại và câu hỏi có cấu trúc |
| `prompt_engineering/` | Hợp đồng prompt, lint và đánh giá |
| `validation_and_safety/` | Kiểm định dữ liệu, evidence và ranh giới an toàn |
| `core_systems/` | Lifecycle, event, messaging, diagnostics và runtime bridge |
| `governance/` | Scope, safety preflight và audit metadata |
| `evolution/` | Benchmark và đề xuất cải tiến có kiểm duyệt |
| `specialized_ai/` | Năng lực theo miền cụ thể |
| `tools_and_automation/` | Scheduler và công cụ có hợp đồng |
| `adapters/`, `data_and_model_adapters/` | Ranh giới tích hợp do host cung cấp |
| `templates/` | Khuôn khởi tạo component |
| `experimental/`, `unclassified/` | Vùng thử nghiệm và phân loại tạm |

## Mô hình nền OM-0

OM-0 được quản lý riêng tại [`foundation_models/openmind_lm.py`](foundation_models/openmind_lm.py). Các file cùng miền:

- `om0_model.py`: tokenizer byte, cấu hình và kiến trúc Transformer.
- `om0_training.py`: đọc corpus, kiểm tra provenance, huấn luyện và quản lý checkpoint.
- `om0_server.py`: API tương thích OpenAI chỉ bind loopback.
- `openmind_lm.py`: CLI train/generate/serve và lớp import tương thích ngược.
- `teacher_data_pipeline.py`: sinh và duyệt mẫu từ các teacher có trọng số mở chạy cục bộ.
- `teacher_prompts.jsonl`: prompt hạt giống do dự án tự viết.
- `test_openmind_lm.py`: kiểm thử tokenizer, mô hình và cổng dữ liệu.

Trọng số teacher tải bằng Ollama; corpus sinh ra nằm trong `training-data/`; checkpoint OM-0 nằm trong `artifacts/`. Các dữ liệu và trọng số này không thuộc Git. OM-0 dùng tokenizer byte và kiến trúc riêng, vì vậy không thể nạp trực tiếp checkpoint Qwen3 vào OM-0; Qwen3 chỉ là teacher tạo ví dụ văn bản đã qua review.

## Hybrid MoE experimental language model

Xem [HYBRID_MOE.md](foundation_models/HYBRID_MOE.md) để huấn luyện, lưu/khôi phục checkpoint riêng, chạy inference server và đăng ký provider. Hybrid MoE không thay thế hoặc ghi đè OM-0. Chỉ được đánh dấu đã huấn luyện sau khi có checkpoint thực tế và kết quả benchmark.

## Ranh giới runtime

- Loader executable hiện hỗ trợ JavaScript/ESM đã review.
- Python/GDScript có thể xuất hiện trong catalog hoặc source; Node.js không tự thực thi hai ngôn ngữ đó.
- `sources/` không được registry tự động import hay chạy.
- Component không tự có quyền gọi model API, đọc credential, shell, network hoặc external write.
- Deterministic rules và lexical/vector retrieval không phải LLM.
- Machine-learning components là các thuật toán đã nêu trong manifest; chúng không mặc định là neural networks hoặc language models.
- VectorSimilarityIndex nhận embedding do caller tạo; nó không có embedding model.

## Từ ý tưởng đến component

1. Chọn một trách nhiệm nhỏ, không trùng component hiện có.
2. Kiểm tra [duplicate catalog](../CATALOG/duplicates.json) và dependency.
3. Tạo manifest, entrypoint, contract và test.
4. Ghi provenance khi chuyển hóa từ nguồn bên ngoài.
5. Chạy catalog build và test liên quan.
6. Chỉ bật `enabled: true` sau review.

```bash
npm --prefix library run catalog:build
npm --prefix library test
```

*Thư viện tốt không phải thư viện có nhiều module nhất, mà là nơi mỗi module biết mình được phép làm gì — và điều gì nằm ngoài phạm vi của nó.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
