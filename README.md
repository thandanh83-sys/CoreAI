# CoreAI — AI Component Library

Kho thành phần AI được tổ chức theo **chức năng kỹ thuật**, không theo tên dự án nguồn. CoreAI hướng tới các hệ thống AI tự xây dựng; mã từ repository khác được dùng để nghiên cứu, tách kiến trúc và chuyển hóa thành module độc lập. Không đưa API model của bên thứ ba vào đường suy luận lõi.

## Cấu trúc

- `library/`: thành phần có thể tái sử dụng và registry tự nạp.
- `sources/`: snapshot mã nguồn gốc; không tự động thực thi.
- `configs/`: profile cấu hình phụ trợ.
- `CATALOG/`: danh mục module, agent, profile và tìm kiếm.
- `docs/`: kiến trúc, mở rộng và kiểm định.

## Thành phần đã tích hợp

| Nhóm | Thành phần | Trách nhiệm |
|---|---|---|
| Input | Text Preprocessor | Chuẩn hóa văn bản tiếng Việt, viết tắt, stopwords và từ vựng cấu hình |
| Input | Intent Classifier | Nhận diện intent theo luật có thể cấu hình; không phải ML |
| Input | Entity Extractor | Dò tên/alias trong tập dữ liệu caller cung cấp |
| Input | Document Chunker | Chia văn bản theo ranh giới câu, giữ offset nguồn và cửa sổ ngữ cảnh trước |
| Knowledge | Local Text Search | Exact-field ranking, inverted index, TF-IDF; không phải vector search |
| Knowledge | Knowledge Graph | Quan hệ thực thể và tìm đường đi có giới hạn |
| Memory | Conversation Context Memory | Nhớ ID thực thể/intent tạm thời, có giới hạn; không lưu raw conversation |
| Core | Request Response Bus | Giao tiếp event và request/response qua transport được inject |
| Core | Diagnostic Runner | Chạy health checks do caller cung cấp, trả báo cáo có cấu trúc và hỗ trợ hủy |
| Output | Response Normalizer | Chuẩn hóa cấu trúc kết quả, không phụ thuộc DOM |
| Output | Extraction Pass Merger | Hợp nhất nhiều lượt trích xuất, lượt trước ưu tiên khi span chồng lấn |
| Validation | Evidence Tone Validator | Kiểm tra trích dẫn nguyên văn và quy tắc tone cấu hình |
| Validation | Source Span Aligner | Căn chỉnh đoạn trích với văn bản nguồn và trả khoảng ký tự/token |
| Validation | Few-Shot Alignment Validator | Kiểm tra nhãn trong ví dụ few-shot có căn cứ trong nguồn hay không |
| Validation | Dataset Integrity Validator | Kiểm tra index/detail, ID thiếu/trùng/mồ côi ở chế độ chỉ đọc |
| Conversation | Contemplative Question Engine | Chọn câu hỏi gợi mở theo template/corpus và tín hiệu cấu trúc |
| Specialized | Vietnamese Poetry Surface Analyzer | Thống kê dấu thanh và ngữ cảnh dòng thơ bằng heuristic |
| Agent | Agent Pipeline Orchestrator | Điều phối registry-injected theo pipeline tuần tự/song song |
| Agent | Local Knowledge Agent | Agent truy xuất tri thức cục bộ, đọc dữ liệu và so sánh metadata |

## Thành phần nền hiện có

- Prompt Linter Core và Agent Contract Builder.
- Utility Decision Engine, Metric State Assessment Engine và Needs-Driven Utility Agent.
- Local Agent Runtime, Versioned State Store, JSON Content Registry và Cached JSON Data Hub.
- Lifecycle State Machine, Condition Evaluation Engine, Objective Evaluator, Spatial Grid Memory và Dialogue Rule Engine.
- Event Bus, Diagnostic Runner, Game Content Validator/QA Agent, Game Content Role Catalog và Sequence Scheduler.

## Thêm thành phần mới

Đọc [docs/ADDING_COMPONENTS.md](docs/ADDING_COMPONENTS.md). Tạo thư mục chức năng, khai báo `component.json`, triển khai theo runtime phù hợp. Không cần sửa registry hoặc router trung tâm để component được phát hiện.

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```

## Nguyên tắc độc lập

- Không dùng Groq, OpenAI, DeepSeek, Gemini hoặc API model bên ngoài làm lõi suy luận.
- Không nhập provider adapter từ source snapshots vào runtime.
- Registry chỉ quét `library/`; snapshot trong `sources/` không được import hoặc thực thi tự động.
- Runtime Node.js tự nạp JavaScript/ESM. Python chỉ được gọi qua PythonRuntimeAdapter tường minh, giới hạn đường dẫn/kích thước/thời gian; không tự động cài dependency hay nạp mã từ xa.
- Không coi component được phát hiện là component đã kiểm định.
- Không gọi TF-IDF, rule matching, template selection hay heuristics là mô hình suy luận.

## Nguồn đã nghiên cứu

- [van_hien — source review](docs/VAN_HIEN_SOURCE_REVIEW.md): 11 specialist modules được phân loại theo hành vi thực tế; 15 component độc lập được tách/tích hợp.
- [Plants-vs.-Zombies — source review](docs/PLANTS_VS_ZOMBIES_SOURCE_REVIEW.md): provider-free content QA, role metadata, event bus và sequence scheduler.
- [Dungeon — source review](docs/DUNGEON_SOURCE_REVIEW.md): state/utility systems, local runtime và dialogue rules.
- [Import status](docs/IMPORT_STATUS.md): số lượng source snapshots và phạm vi còn thiếu.

## van_hien second-pass extraction

The second review extracted a provider-independent Diagnostic Runner from the source audit pattern and strengthened Evidence Tone Validator with Markdown quote extraction and actionable failure suggestions. Browser IndexedDB, PWA/offline cache management, and corpus-writing/enrichment scripts remain source-only because they are browser-bound, application-specific, or heuristic data mutations.

## Plants-vs.-Zombies source extraction

The source AI Content Studio was split into provider-independent pieces: Cached JSON Data Hub, Game Content Validator, Game Content QA Agent, Bounded Task Memory and a metadata-only catalog of its 12 specialist roles. Those roles are not autonomous agents. The original OpenAI-compatible provider adapter and model-based generation/review remain excluded from active CoreAI.

The source's Godot event hub and wave-run cancellation pattern were generalized into Event Bus and Sequence Scheduler. Gameplay-specific Godot code remains source-only.

## Google LangExtract source extraction

- [LangExtract source review](docs/LANGEXTRACT_SOURCE_REVIEW.md): kiểm kê 117 tệp code/config, phân loại pipeline, provider, test, workflow và tooling tại commit `ec15331e72093e5ae7c9fa40c7b508ef2666b824`.
- Các năng lực provider-independent được chuyển hóa thành Document Chunker, Source Span Aligner, Few-Shot Alignment Validator và Extraction Pass Merger. Không mirror toàn bộ LangExtract hoặc đưa model provider/API vào runtime CoreAI.


## Google ADK TypeScript source extraction

- [Google ADK JS source review](docs/GOOGLE_ADK_JS_SOURCE_REVIEW.md): focused review of the TypeScript ADK workflow graph, node scheduler, retry, cancellation and execution contracts.
- The provider-independent workflow graph concepts were implemented as `WorkflowGraphEngine`: validated DAG dependencies, bounded concurrency, conditions, retries, timeouts and cancellation. This is a local deterministic executor, not an LLM planner or a full ADK port.


## Preserved upstream source archives

- Full Google LangExtract text source snapshot: `sources/vendor/google-langextract/` (pinned commit `ec15331e72093e5ae7c9fa40c7b508ef2666b824`). The archive includes source, tests, examples, benchmarks, skills, docs, scripts, workflows and configuration; binary image references are indexed separately.
- See `sources/vendor/google-langextract/ARCHIVE_INFO.md` and `ARCHIVE_MANIFEST.json`. The snapshot is reference-only and is not executed by CoreAI.
- Selected concepts adapted into native CoreAI components are documented in `docs/LANGEXTRACT_SOURCE_REVIEW.md`.
