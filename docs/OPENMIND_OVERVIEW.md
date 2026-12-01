# OpenMind — Architecture Overview

## 1. Mục tiêu

OpenMind là kho nghiên cứu + thư viện component độc lập. Repository có hai lớp rõ ràng:

- **Research/archive:** `sources/` giữ mã nguồn upstream và source snapshots để tra cứu, học hỏi và đối chiếu.
- **Active library:** `library/` chứa code đã được chuyển hóa sang contract/runtime của OpenMind, có manifest và test.

Registry chỉ quét `library/`; archive không được tự động import hoặc chạy.

## 2. Inventory cập nhật 2026-12-01

| Chỉ số | Giá trị | Ý nghĩa |
|---|---:|---|
| Component manifests | 69 | Manifest tìm thấy dưới `library/`, có 1 adapter đang disabled |
| Enabled components | 68 | Thành phần được bật trong catalog phát hiện |
| Machine-learning modules | 7 | Naive Bayes, KNN, Decision Tree, Probability Averaging Ensemble, K-Means, Q-Learning và Collaborative Filtering |
| Agent manifests | 6 | Chỉ type `agent`, không tính system điều phối |
| Historical module records | 55 | Mục trong `CATALOG/modules.json`; có cả source-only/superseded |
| Source archive | Separate | 48 AI submodules + 16 submodules nền tảng/nguồn khác; tất cả vẫn là reference cho tới khi được chuyển hóa và kiểm thử |
| Pinned AI source submodules | 48 | Được quản lý trong `sources/ai-ecosystem/SOURCE_IMPORT.json`; không tự động chạy hoặc cài dependency |
| AI metadata-only references | 17 | Đã rà soát nhưng chưa nhập mã nguồn |
| Task-bot blueprints | 9 | Cấu hình vai trò trong `agents/bots/registry.json`; chưa phải bot runtime |

Số liệu hiện tại được đối chiếu với `CATALOG/discovered-components.json` và `CATALOG/discovered-agents.json`. Snapshot Git-tree 955 entries ở commit `f4b810e2ccf82b3b4b1be483ccbd91dea356e47a` là baseline lịch sử, không phải số file của HEAD hiện tại. Component count bao gồm module ensemble vừa được kiểm thử trên fixture synthetic; điều đó không đồng nghĩa ensemble đã chứng minh ưu thế trên dữ liệu production. Agent manifests hiện là **6**; chương trình competency cho Agent vẫn giới hạn 5 Agent và loại trừ Native Bot Capability Agent.


File inventory đầy đủ được ghi tại [OpenMind File Inventory](OPENMIND_FILE_INVENTORY.md); định hướng tự phát triển và kết hợp năng lực nằm trong [Self-Development Master Plan](OPENMIND_SELF_DEVELOPMENT_MASTER_PLAN.md) và [Capability Fusion Lab](../experiments/capability-fusion-lab/README.md). Lộ trình đọc khuyến nghị được tập trung tại [OpenMind Learning Path](OPENMIND_LEARNING_PATH.md). Đây là điểm vào để phân biệt implementation hiện tại, capability mới có nền tảng, đề xuất chưa làm và source tham khảo.

## 3. Source archive

Các nguồn tham khảo được phân loại theo chức năng trong [sources/README.md](../sources/README.md). Tên thư mục nội bộ không thay thế upstream identity; repository URL, source commit và license status được quản lý trong `CATALOG/repositories.json` và `docs/IMPORT_STATUS.md`.

## 4. Phân lớp hoạt động

### `agent_systems`
`agent-pipeline-orchestrator`, `game-content-qa-agent`, `host-agent`, `local-knowledge-agent`, `needs-driven-utility-agent`, `network-policy-agent`, `task-playbook-planner`, `work-item-dispatch-planner`, `workflow-graph-engine`

### `adapters`
`external-agent-adapter` — read-only protocol; transport/authorization do host inject

### `data_and_model_adapters`
`model-provider-router`

### `evolution`
`evolution-engine` — so sánh benchmark baseline/candidate, không tự sửa repo
`skill-forge` — đề xuất kỹ năng có chứng cứ; không tự publish

### `conversation_systems`
`contemplative-question-engine`, `dialogue-rule-engine`

### `core_systems`
`condition-engine`, `diagnostic-runner`, `event-bus`, `lifecycle-state-machine`, `local-agent-runtime`, `python-runtime-adapter`, `request-response-bus`

### `input_processing`
`document-chunker`, `entity-extractor`, `intent-classifier`, `text-preprocessor`

### `knowledge_systems`
`cached-json-data-hub`, `json-content-registry`, `knowledge-graph`, `local-text-search`, `vector-similarity-index`

### `machine_learning`
`naive-bayes-text-classifier`, `knn-classifier`, `decision-tree-classifier`, `probability-averaging-ensemble`, `kmeans-clustering`, `q-learning-agent`, `collaborative-filtering-recommender`

### `governance`
`audit-logger`, `safety-invariant-checker`, `scope-router` — local preflight/audit foundations

### `memory_systems`
`bounded-task-memory`, `conversation-context-memory`, `experience-archive`, `grid-memory`, `unified-memory`, `versioned-state-store`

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
`dataset-integrity-validator`, `evidence-tone-validator`, `few-shot-alignment-validator`, `platform-request-validator`, `source-span-aligner`

## 5. Agent và điều phối

- **AgentRegistry:** phát hiện agent qua manifest, kiểm tra key/capability và dispatch intent.
- **AgentPipelineOrchestrator:** lớp facade cho intent routing và pipeline tuần tự/song song.
- **WorkflowGraphEngine:** scheduler DAG; kiểm tra node/dependency/cycle, giới hạn concurrency, condition, retry, timeout và cancellation.
- **HostAgent:** lớp supervisor cục bộ kết nối playbook đã duyệt với handler do host inject; mọi capability phải có chính sách `read`/`write`, được authorization trước khi chạy, và capability `write` luôn cần approval verifier tin cậy. Có thể inject ScopeRouter/SafetyInvariantChecker để chặn trước thực thi, AuditLogger để ghi quyết định metadata trước khi chạy (audit lỗi thì fail-closed), và ExperienceArchive để lưu metadata run; không lưu raw input/output.
- **TaskPlaybookPlanner:** chọn playbook đã được duyệt theo intent/capabilities và kiểm tra DAG; không tự sinh plan tùy ý, không thực thi node.
- **PlatformRequestValidator:** kiểm tra request envelope, kích thước dữ liệu và so khớp actor với principal đã xác thực; bản thân validator không thay thế authentication/API gateway.
- **SequenceScheduler:** chạy chuỗi bước tuần tự có delay/cancel.
- **LocalAgentRuntime:** coordinator vòng đời/trạng thái cục bộ; không phải model runtime.

Các lớp trên có thể phối hợp nhưng không phải bản sao nhau. Xem `CATALOG/duplicates.json`. Bản phân loại các phương pháp đã nghiên cứu nằm tại [AI Paradigms & Research](AI_PARADIGMS_AND_RESEARCH.md).

## 6. Giao tiếp và dữ liệu

- **EventBus:** publish/subscribe event.
- **RequestResponseBus:** request/reply có correlation và transport được inject.
- **LocalTextSearch:** lexical retrieval (inverted index/TF-IDF), không phải vector database.
- **LocalKnowledgeAgent.answerExtractive:** primitive hỏi đáp trích xuất chỉ đọc; kiểm SHA-256 nội dung caller đưa vào, căn span nguyên văn và từ chối khi độ phủ từ khóa thấp. Snapshot Git chỉ là tham chiếu caller khai báo; chưa có corpus loader, CLI, HostAgent pipeline hay kiểm chứng ngữ nghĩa.
- **VectorSimilarityIndex:** xếp hạng vector in-memory theo cosine/dot/Euclidean; caller phải cung cấp embedding.
- **KnowledgeGraph:** quan hệ thực thể và traversal có giới hạn.
- **JsonContentRegistry:** record ID index.
- **CachedJsonDataHub:** cache collection JSON theo tên file.
- **VersionedStateStore:** persistence có version/schema/migration/backup.
- **ExperienceArchive:** bounded, scope-filtered run metadata, step status traces and evaluator outcomes; raw prompts/outputs are rejected.
- **UnifiedMemory:** scoped provenance-backed fact ledger with append-only retract/supersede events and exact-field search; no embeddings or distributed sync.
- **ScopeRouter / SafetyInvariantChecker:** default-deny scope routing and declarative preflight checks; HostAgent can inject them before handlers run. They are not authentication, sandboxing or a firewall.
- **AuditLogger:** local metadata-only hash-chain journal; HostAgent can append allow/deny/preflight/result events and fails closed if the pre-execution append fails. It is not a digital signature or immutable remote service.
- **ExternalAgentAdapter:** read-only request/response contract over host-injected transport; no direct network client.
- **EvolutionEngine:** baseline/candidate benchmark comparison via host runner; no code generation or repo write.
- **SkillForge:** mines recurring ordered capability patterns from completed, evaluator-approved runs and emits non-executable proposals; no code or registry publication.
- **ConversationContextMemory / BoundedTaskMemory / GridMemory:** các phạm vi memory khác nhau, không gom thành một store chung.

## 7. Prompt, validation và grounding

Prompt Linter Core là logic kiểm định; Prompt Linter Agent chỉ là facade. Agent Contract Builder chuẩn hóa input/output contract. Document Chunker giữ source offsets; Source Span Aligner kiểm tra đoạn trích; Few-Shot Alignment Validator kiểm tra ví dụ; Extraction Pass Merger xử lý nhiều lượt trích xuất. Evidence Tone Validator và Dataset Integrity Validator là các quality gate độc lập.

## 8. Các năng lực không được tuyên bố quá mức

- Có `ModelProviderRouter` để chọn adapter được inject theo operation/model/capability; chưa có provider adapter cụ thể hoặc model runtime hoạt động.
- Có `VectorSimilarityIndex` cho vector đã có sẵn; chưa có embedding model, text-to-embedding pipeline hay persistent vector database.
- UnifiedMemory hiện là local provenance fact ledger và ExperienceArchive là execution metadata archive; chưa có vector/semantic retrieval, distributed memory, automatic consolidation hay continual model learning.
- Các module ML mới là thuật toán cổ điển có contract/test; chưa có neural-network training stack hoặc model weights.
- Đã có provider HTTP tương thích OpenAI Chat Completions và facade hội thoại nhiều lượt, có thể nối model server cục bộ qua createOpenMindMaster({ openAICompatible }); đây là mã runtime, chưa chứng minh model server/trọng số đã được cài trên máy host.
- TransformersJSPipelineAdapter vẫn là adapter tùy chọn, manifest disabled; không tự tải runtime/model weights.
- Agent vẫn được discovery theo catalog; khi host cấu hình model server, GenerativeAI và GenerativeConversation dùng chung provider/Core, còn GenerativePlanCreator sinh DAG từ capability đang đăng ký. Không cấu hình provider thì hệ thống trả trạng thái unavailable thay vì giả lập inference.
- `NetworkPolicyAgent` hiện là read-only static analysis, trạng thái cần adaptation; không được xem là hệ thống bảo mật đã kiểm định.

## 9. Build và kiểm thử

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```

CI workflow `.github/workflows/openmind-checks.yml` chạy JavaScript/agent tests, Python Prompt Linter, catalog generation, platform/config validators, capability catalogs, benchmark registry và governance schema structure checks.

## 10. Quy tắc mở rộng

1. Tìm module hiện có theo capability trước khi tạo module mới.
2. Nếu cùng capability, mở rộng module hiện hữu hoặc tạo facade mỏng; không sao chép logic.
3. Mỗi component phải có manifest, contract, test và provenance.
4. Giữ mã upstream trong `sources/`; chỉ chuyển phần provider-independent có ích.
5. Không xóa archive vì chưa tích hợp; cập nhật status và lý do giữ source-only.


## 11. Unified platform target

OpenMind hướng tới một hệ thống AI dùng chung cho iOS, Android, Web, CLI và automation. Kiến trúc đích, luồng request, data contracts và ranh giới an toàn được mô tả tại [Unified AI Platform Architecture](UNIFIED_AI_PLATFORM_ARCHITECTURE.md).

- Sáu nhóm mục tiêu có 21 vai trò; trạng thái và mapping theo component được theo dõi riêng trong `CATALOG/platform-agent-groups.json`.
- Ma trận triển khai: [Platform Agent Roadmap](PLATFORM_AGENT_ROADMAP.md).
- Request envelope: `schemas/platform-request-envelope.schema.json`.
- Resource taxonomy: `CATALOG/resource-taxonomy.json`.
- Bốn lớp nội dung: `prompts/`, `knowledge/`, `configs/` + `library/`, và `playbooks/`; `experiments/` lưu nghiên cứu; `sources/` tiếp tục giữ upstream snapshots.

### Ranh giới hiện tại

OpenMind chưa có API Gateway đa nền tảng, cross-device session service, mobile adapters, concrete provider adapters/model runtime, shared distributed store, vector database, multimodal pipeline hoặc approval service. `RequestResponseBus` có BroadcastChannel transport mẫu, không phải giao thức đồng bộ qua Internet. `ModelProviderRouter` chỉ chọn adapter đã được caller đăng ký, không cung cấp API client hoặc credentials. `WorkflowGraphEngine` thực thi DAG do caller cung cấp; `TaskPlaybookPlanner` chỉ chọn kế hoạch từ playbook đã duyệt, không tự phân rã tác vụ tùy ý và không chạy task. `VersionedStateStore` là local file persistence, không phải shared database.

Không tạo manifest rỗng để đánh dấu agent tương lai là active. Chỉ nâng trạng thái roadmap khi có implementation, contract, test và CI.

## 12. Expanded capability taxonomy

The repository tracks 200 additional capability areas in `CATALOG/expanded-capabilities.json`, numbered 9–208 across seven groups. The records are reference-only and map partial foundations or implementation gaps; they do not register additional runtime components. See [Expanded Capability Catalog](EXPANDED_CAPABILITY_CATALOG.md).
## 13. DeepSeek source archive

Eight official DeepSeek repositories are pinned as Git submodules under `sources/deepseek/`. The full default-branch tracked trees are referenced by exact commit SHA; use `git clone --recurse-submodules` or `git submodule update --init --recursive` to materialize the source code. Model weights are not included. See `docs/DEEPSEEK_SOURCE_REVIEW.md`.
