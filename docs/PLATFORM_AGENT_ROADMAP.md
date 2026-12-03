# Platform Agent Roadmap

## Vai trò mở rộng

21 vai trò dưới đây là lớp nền. Catalog [200 vai trò con](../CATALOG/future-agent-roles.json) mở rộng theo năm domain và liên kết bằng parent role IDs. Toàn bộ là đề xuất, không phải agent runtime đã đăng ký. Xem [Future Agent Role Expansion](FUTURE_AGENT_ROLE_EXPANSION.md).

## Cách đọc trạng thái

Danh sách này mô tả **21 vai trò mục tiêu** trong sáu nhóm; không phải danh sách agent đang chạy.

- `PARTIAL`: có component nền tảng nhưng chưa hoàn thành vai trò end-to-end.
- `NOT_IMPLEMENTED`: chưa có implementation hoạt động cho vai trò.

## 1. Gateway & Routing

| Vai trò | Trạng thái | Nền tảng hiện có / phần còn thiếu |
|---|---|---|
| Intent & Context Router | PARTIAL | Intent Classifier, AgentRegistry, AgentPipelineOrchestrator; chưa có gateway/session context đa thiết bị |
| Multimodal Normalizer | FROZEN | Image/audio/video pipeline không thuộc phạm vi triển khai hiện tại |
| Session & Device Sync | NOT_IMPLEMENTED | BroadcastChannel transport không phải cross-device service |

## 2. Planning & Orchestration

| Vai trò | Trạng thái | Nền tảng hiện có / phần còn thiếu |
|---|---|---|
| Task Decomposer | PARTIAL | TaskPlaybookPlanner chọn playbook đã duyệt, kiểm tra DAG và tạo plan khai báo; chưa có free-form model planning hoặc execution |
| Workflow Supervisor | PARTIAL | `HostAgent` kết hợp playbook đã duyệt, handler do host inject, chính sách capability `read`/`write`, kiểm tra quyền trước khi chạy và thực thi DAG cục bộ; vẫn thiếu API ingress, durable jobs, distributed supervision, persisted leases và provider fallback |
| Human-in-the-Loop Approval | NOT_IMPLEMENTED | Chưa có approval workflow hoặc audit-bound confirmation |

## 3. Discovery & Ingestion

| Vai trò | Trạng thái | Nền tảng hiện có / phần còn thiếu |
|---|---|---|
| Source Crawler & API Sync | NOT_IMPLEMENTED | Chưa có crawler/scheduler/API sync service |
| Document & Media Extractor | PARTIAL | Document Chunker, Source Span Aligner, Extraction Pass Merger; chưa có multimodal extraction |
| Deduplication & Change Detector | PARTIAL | JSON registry/dataset consistency checks; thiếu fingerprint, snapshots và change feed |

## 4. Knowledge & Memory

| Vai trò | Trạng thái | Nền tảng hiện có / phần còn thiếu |
|---|---|---|
| Taxonomy & Auto-Tagging | PARTIAL | Có taxonomy tĩnh; chưa có tagging pipeline, provenance và confidence |
| Embedding & Graph Linker | PARTIAL | KnowledgeGraph đã có; embedding/vector indexing chưa có |
| Long-Term Memory Curator | PARTIAL | Có bounded/local memory và VersionedStateStore; chưa có profile curation và distributed consent lifecycle |
| RAG Retrieval & Reranker | PARTIAL | LocalTextSearch + KnowledgeGraph + LocalKnowledgeAgent; chưa có vector retrieval/reranker |

## 5. Specialist & Execution

| Vai trò | Trạng thái | Nền tảng hiện có / phần còn thiếu |
|---|---|---|
| Reasoning & Analysis | PARTIAL | Objective/Utility/State engines deterministic; chưa có model-backed reasoning agent |
| Code & Automation Builder | NOT_IMPLEMENTED | PythonRuntimeAdapter không phải code-generation agent hay sandbox tổng quát |
| Creative & Localization | PARTIAL | Có text preprocessing/normalization và poetry heuristics; chưa có generation/translation runtime |
| Client Action Bridge | NOT_IMPLEMENTED | Chưa có mobile actions, push, webhook executor hoặc permission broker |

## 6. Governance, QA & Ops

| Vai trò | Trạng thái | Nền tảng hiện có / phần còn thiếu |
|---|---|---|
| Validator & Guardrail | PARTIAL | AgentContractBuilder, Prompt Linter, Evidence Tone và Dataset Integrity; chưa có policy/DLP tập trung |
| Critic & Hallucination Checker | PARTIAL | Source-span/few-shot grounding; không phải general fact-checker |
| Health Monitor & Link Auditor | PARTIAL | DiagnosticRunner chạy checks được inject; chưa có scheduled external link auditor |
| Cost & Latency Optimizer | NOT_IMPLEMENTED | Concurrency/timeout không thay thế cost metering, latency telemetry hoặc model optimizer |

## 4 agent xương sống: thứ tự triển khai

| Ưu tiên | Vai trò | Tình hình |
|---:|---|---|
| 1 | Router | Dùng lại intent classifier/registry/pipeline; bổ sung gateway auth và context contract |
| 2 | Task Decomposer | Đã có deterministic playbook planner; mở rộng registry playbook và tích hợp execution sau khi có gateway/policy |
| 3 | RAG / Knowledge | Ghép local search, graph, source citations; sau đó mới thêm embeddings/reranking |
| 4 | Validator | Ghép schema, evidence, policy và output checks thành quality gate |

## Giai đoạn phát triển

1. **MVP local:** CLI hoặc Web, request schema, router, predefined workflow, local retrieval và validator.
2. **Platform backend:** API gateway, identity/permissions, task/session storage, asset upload và event delivery.
3. **Provider/model layer:** provider-neutral interfaces, quotas, telemetry, retry/fallback policy và budget.
4. **Mobile:** iOS/Android client gọi cùng API, upload asset reference và nhận task updates.
5. **Expansion:** scheduled discovery, embeddings/reranking cho văn bản, approval gate và client action bridge. Multimodal ingestion đang FROZEN, không thuộc giai đoạn hiện tại.

## Điều kiện chuyển một vai trò sang ACTIVE

- Có owner duy nhất cho capability; không sao chép logic component khác.
- Có manifest, contract và request/response schema.
- Có unit + integration tests cho lỗi, timeout, cancellation và permission boundary.
- Có provenance/license cho code được chuyển hóa.
- CI thành công và tài liệu được cập nhật.


## Implementation note — first platform runtime components

- `PlatformRequestValidator` validates the shared request contract, input bounds, supported source channels and RFC 3339 timestamps. Its principal-binding method compares the request actor with a trusted principal supplied by an authentication adapter; it does not authenticate users itself.
- `TaskPlaybookPlanner` matches an explicit intent and requested capability set to a reviewed playbook, rejects ambiguous matches, validates dependencies/cycles and marks approval-required steps. It returns `planned_not_started`; it never executes a tool or invents a new workflow.
- These two components are foundation modules, not an API Gateway or a complete end-to-end multi-agent platform.
