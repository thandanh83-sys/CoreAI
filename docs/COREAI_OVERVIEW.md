# CoreAI — Architecture Overview

## 1. Mục tiêu

CoreAI là kho nghiên cứu + thư viện component độc lập. Repository có hai lớp rõ ràng:

- **Research/archive:** `sources/` giữ mã nguồn upstream và source snapshots để tra cứu, học hỏi và đối chiếu.
- **Active library:** `library/` chứa code đã được chuyển hóa sang contract/runtime của CoreAI, có manifest và test.

Registry chỉ quét `library/`; archive không được tự động import hoặc chạy.

## 2. Inventory tại lần rà soát 2026-11-29

| Chỉ số | Giá trị | Ý nghĩa |
|---|---:|---|
| Git-tracked files | 481 | Toàn bộ blob trong cây `main` tại commit rà soát |
| Component manifests | 43 | Manifest tìm thấy dưới `library/` |
| Enabled components | 43 | Thành phần được bật trong catalog phát hiện |
| Agent manifests | 5 | Chỉ type `agent`, không tính system điều phối |
| Historical module records | 55 | Mục trong `CATALOG/modules.json`; có cả source-only/superseded |
| Source archive | Separate | Không tính là runtime component |

Số liệu là snapshot của commit `f448c5609110e87b2b75ef9a3c074a2b8e8eefed`, có thể thay đổi khi thêm component.

## 3. Source archive

Các nguồn tham khảo được phân loại theo chức năng trong [sources/README.md](../sources/README.md). Tên thư mục nội bộ không thay thế upstream identity; repository URL, source commit và license status được quản lý trong `CATALOG/repositories.json` và `docs/IMPORT_STATUS.md`.

## 4. Phân lớp hoạt động

### `agent_systems`
`agent-pipeline-orchestrator`, `game-content-qa-agent`, `local-knowledge-agent`, `needs-driven-utility-agent`, `network-policy-agent`, `workflow-graph-engine`

### `conversation_systems`
`contemplative-question-engine`, `dialogue-rule-engine`

### `core_systems`
`condition-engine`, `diagnostic-runner`, `event-bus`, `lifecycle-state-machine`, `local-agent-runtime`, `python-runtime-adapter`, `request-response-bus`

### `input_processing`
`document-chunker`, `entity-extractor`, `intent-classifier`, `text-preprocessor`

### `knowledge_systems`
`cached-json-data-hub`, `json-content-registry`, `knowledge-graph`, `local-text-search`

### `memory_systems`
`bounded-task-memory`, `conversation-context-memory`, `grid-memory`, `versioned-state-store`

### `output_processing`
`extraction-pass-merger`, `response-normalizer`

### `prompt_engineering`
`agent-contract-builder`, `prompt-linter-agent`, `prompt-linter-core`

### `reasoning_and_decision`
`objective-evaluator`, `state-assessment-engine`, `utility-engine`

### `specialized_ai`
`game-content-role-catalog`, `game-content-validator`, `vietnamese-poetry-surface-analyzer`

### `tools_and_automation`
`sequence-scheduler`

### `validation_and_safety`
`dataset-integrity-validator`, `evidence-tone-validator`, `few-shot-alignment-validator`, `source-span-aligner`

## 5. Agent và điều phối

- **AgentRegistry:** phát hiện agent qua manifest, kiểm tra key/capability và dispatch intent.
- **AgentPipelineOrchestrator:** lớp facade cho intent routing và pipeline tuần tự/song song.
- **WorkflowGraphEngine:** scheduler DAG; kiểm tra node/dependency/cycle, giới hạn concurrency, condition, retry, timeout và cancellation.
- **SequenceScheduler:** chạy chuỗi bước tuần tự có delay/cancel.
- **LocalAgentRuntime:** coordinator vòng đời/trạng thái cục bộ; không phải model runtime.

Các lớp trên có thể phối hợp nhưng không phải bản sao nhau. Xem `CATALOG/duplicates.json`.

## 6. Giao tiếp và dữ liệu

- **EventBus:** publish/subscribe event.
- **RequestResponseBus:** request/reply có correlation và transport được inject.
- **LocalTextSearch:** lexical retrieval (inverted index/TF-IDF), không phải vector database.
- **KnowledgeGraph:** quan hệ thực thể và traversal có giới hạn.
- **JsonContentRegistry:** record ID index.
- **CachedJsonDataHub:** cache collection JSON theo tên file.
- **VersionedStateStore:** persistence có version/schema/migration/backup.
- **ConversationContextMemory / BoundedTaskMemory / GridMemory:** các phạm vi memory khác nhau, không gom thành một store chung.

## 7. Prompt, validation và grounding

Prompt Linter Core là logic kiểm định; Prompt Linter Agent chỉ là facade. Agent Contract Builder chuẩn hóa input/output contract. Document Chunker giữ source offsets; Source Span Aligner kiểm tra đoạn trích; Few-Shot Alignment Validator kiểm tra ví dụ; Extraction Pass Merger xử lý nhiều lượt trích xuất. Evidence Tone Validator và Dataset Integrity Validator là các quality gate độc lập.

## 8. Các năng lực không được tuyên bố quá mức

- Không có general-purpose LLM/model registry đã xác minh.
- Không có embedding/vector search chuyên dụng đã xác minh.
- Không có long-term memory backend tổng quát đã xác minh.
- Các agent hiện tại chủ yếu là deterministic/local wrappers; không tự suy luận bằng model nếu không có provider integration rõ ràng.
- `NetworkPolicyAgent` hiện là read-only static analysis, trạng thái cần adaptation; không được xem là hệ thống bảo mật đã kiểm định.

## 9. Build và kiểm thử

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```

CI workflow `.github/workflows/coreai-checks.yml` chạy JavaScript tests, Python Prompt Linter tests và kiểm tra catalog không bị lệch so với manifests.

## 10. Quy tắc mở rộng

1. Tìm module hiện có theo capability trước khi tạo module mới.
2. Nếu cùng capability, mở rộng module hiện hữu hoặc tạo facade mỏng; không sao chép logic.
3. Mỗi component phải có manifest, contract, test và provenance.
4. Giữ mã upstream trong `sources/`; chỉ chuyển phần provider-independent có ích.
5. Không xóa archive vì chưa tích hợp; cập nhật status và lý do giữ source-only.
