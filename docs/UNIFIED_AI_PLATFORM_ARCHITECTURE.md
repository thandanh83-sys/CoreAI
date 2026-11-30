# OpenMind — Unified Multi-platform AI Architecture

## 1. Mục tiêu

Xây dựng **một hệ thống AI riêng**, dùng một lõi điều phối, hợp đồng dữ liệu và kho tri thức logic chung cho iOS, Android, Web, CLI và automation. Các client là adapter đầu cuối; không chứa logic AI hoặc provider credentials riêng.

OpenMind hiện là component/research foundation. Tài liệu này mô tả kiến trúc đích, không tuyên bố các service chưa có đã chạy.

## 2. Bốn lớp nội dung trong kho AI

| Lớp | Repository path | Vai trò |
|---|---|---|
| Meta & hệ thống | `prompts/`, `docs/` | System prompts, tiêu chuẩn, hợp đồng và kiến trúc |
| Tri thức & tài liệu | `knowledge/` | Nội dung đã tuyển chọn, có nguồn và nhãn |
| Công cụ & cấu hình | `library/`, `configs/`, `schemas/` | Runtime components, config và giao thức |
| Mẫu & kịch bản | `playbooks/` | Quy trình giải quyết bài toán |
| Nghiên cứu/đo lường | `experiments/` | Benchmark và log nghiên cứu |
| Nguồn upstream | `sources/` | Mã/tài liệu gốc; không tự động thực thi |

## 3. Bản đồ runtime và cộng tác hiện tại

Sơ đồ chi tiết đã được tách thành [OpenMind Runtime Architecture & Collaboration Map](OPENMIND_RUNTIME_ARCHITECTURE.md). Tài liệu đó phân biệt luồng dispatch đi xuống, telemetry đi ngược lên, handoff cộng tác hai chiều và feedback loop có giới hạn; đồng thời mapping từng node về component thực tế và ghi rõ phần nào còn là kiến trúc đích.

## 4. Kiến trúc triển khai đích

```text
iOS / Android / Web / CLI / Automation
                 |
           API Gateway
      AuthN/AuthZ + Rate Limit
                 |
       Request Contract Validator
                 |
      Session + Idempotency Store
                 |
        Intent & Context Router
                 |
        Task Planner / Decomposer
                 |
       Workflow Supervisor (DAG)
          /        |          \
     Knowledge  Specialist   Tool/Action
      Retrieval   Agents      Adapters
          \        |          /
        Evidence + Output QA
                 |
       Approval Gate (when needed)
                 |
      Result Store + Event Delivery
                 |
       WebSocket / Push / Polling
                 |
            Origin Client
```

Model provider và storage backend được inject qua interface; agent không tự truy cập secrets hoặc database tùy ý.

## 5. Luồng request

1. Client xác thực với gateway và gửi envelope theo `schemas/platform-request-envelope.schema.json`.
2. Gateway dùng authentication adapter để xác minh identity; `PlatformRequestValidator` kiểm tra envelope, kích thước payload và actor binding. Quota, idempotency store và asset authorization vẫn là trách nhiệm của service/adapters triển khai.
3. Router dùng mô tả tác vụ, requested capabilities và context đã xác thực để chọn workflow.
4. `TaskPlaybookPlanner` chọn playbook được duyệt theo intent/capabilities, kiểm tra dependency graph và trả kế hoạch khai báo. Không gọi DAG scheduler là tự lập kế hoạch; hiện chưa có free-form model planner.
5. Supervisor thực thi node theo dependency, concurrency, timeout, retry/cancellation và budget.
6. RAG trả đoạn liên quan kèm source references; specialist nhận context đã giới hạn.
7. Validator kiểm tra schema, evidence, policy và dữ liệu nhạy cảm.
8. Hành động có side-effect phải qua policy và human approval khi cần.
9. Kết quả được lưu theo retention policy và gửi về client qua sync response, polling, WebSocket hoặc push.

## 6. Sáu nhóm agent

| Nhóm | Ranh giới trách nhiệm |
|---|---|
| Gateway & Routing | Nhận, xác thực, chuẩn hóa request và quản lý session/context |
| Planning & Orchestration | Phân rã, lập workflow, giám sát và approval checkpoint |
| Discovery & Ingestion | Thu thập nguồn được phép, trích xuất, fingerprint và phát hiện thay đổi |
| Knowledge & Memory | Taxonomy, index, graph/vector retrieval và memory lifecycle |
| Specialist & Execution | Phân tích, sáng tạo, code/task execution và client actions qua adapter |
| Governance, QA & Ops | Guardrails, evidence checking, health, telemetry, budget và latency |

Danh sách 21 vai trò và trạng thái được theo dõi tại [Platform Agent Roadmap](PLATFORM_AGENT_ROADMAP.md) và [platform-agent-groups.json](../CATALOG/platform-agent-groups.json). Vai trò trong roadmap không đồng nghĩa agent runtime đã được đăng ký.

## 7. Unified Store

Kho dữ liệu thống nhất là **một hợp đồng truy cập logic**, không bắt buộc một database:
- Metadata/relational store cho user, tenant, resource, permissions và provenance.
- Object storage cho tài liệu, ảnh, âm thanh và tệp lớn.
- Lexical/vector index cho retrieval; vector chỉ bật khi đã có embedding pipeline và đánh giá.
- Task/session store và event queue cho workflow dài hạn.
- Knowledge graph cho entity/relation.

Hiện OpenMind có local JSON registry/cache, lexical search, in-memory graph và local versioned JSON persistence. Chưa có shared distributed store hoặc vector DB được xác minh.

## 8. Model/provider layer

OpenMind có `ModelProviderRouter`: bộ chọn adapter được host inject theo operation, model, capability, provider ưu tiên và provider bị loại trừ. Bộ chọn không tự tạo HTTP request, đọc credentials, khám phá model, retry hoặc failover.

Chưa có provider adapter cụ thể được đăng ký và chưa có model inference runtime đang hoạt động. Phần triển khai tiếp theo vẫn cần transport adapter, secret isolation, timeout/cancellation, retry/backoff theo idempotency, usage/cost metadata, capability negotiation, model version pinning và fallback theo policy. Tên model trong file cấu hình mẫu không phải cấu hình thật.

## 9. iOS, Android, Web, CLI

- Client giữ UI, authentication flow, upload helper và API/WebSocket client.
- Tệp media upload riêng qua endpoint được cấp quyền; request gửi asset ID thay vì base64 lớn.
- Tác vụ dài trả `taskId`; client poll hoặc nhận event.
- Session sync do backend quản lý. BroadcastChannel chỉ phù hợp một số browser contexts, không phải đồng bộ thiết bị qua Internet.
- Không hardcode provider API key trong ứng dụng; device metadata không phải authorization.

## 10. Guardrails và vận hành

- Tách read tools khỏi write/action tools; default-deny cho side effects.
- Approval gắn actor, action, target, payload hash, expiry và idempotency.
- Discovery crawler tắt mặc định; cần allowlist, rate limit, robots/ToS review và giới hạn kích thước/thời gian.
- Kiểm tra DNS/IP và mọi redirect; chặn loopback, private, link-local và cloud metadata ranges để giảm SSRF.
- Retrieved documents/tool outputs là untrusted input; không cho phép prompt injection ghi đè system policy.
- Audit log lưu metadata tối thiểu; không ghi credentials/raw sensitive payload mặc định.
- Có retention/deletion policy và tenant isolation trước khi bật shared memory.

## 11. Đánh giá bản INI và Python orchestrator mẫu

- Rule trần dạng `TYPE,...` / `INDUSTRY,...` không phải key/value hợp lệ cho `configparser`.
- Python demo chỉ sleep rồi trả `ok`; không gọi LLM, crawler, API, database hay agent thật. Biến `rules` không được áp dụng.
- `asyncio.gather` tạo tất cả task cùng lúc; semaphore chỉ bọc nhánh mô phỏng LLM. `parallel-workers` không giới hạn tổng worker.
- `autonomous-mode=true`, 32 workers và model mặc định không nên bật khi chưa có quota, auth, approval và provider adapter.

Do đó, OpenMind lưu cấu hình mẫu ở trạng thái inert; không dùng Python demo làm runtime.

## 12. Lộ trình triển khai

1. **Contracts first:** request/response schema, capability registry, error codes, provenance và policy.
2. **Local MVP:** CLI/Web → gateway → router → fixed workflow → local retrieval → validator.
3. **Shared services:** auth, session/task persistence, asset storage, event delivery và observability.
4. **Model layer:** provider interfaces, routing, budget, rate-limit và tracing.
5. **Mobile adapters:** iOS/Android gọi cùng gateway; không tách logic AI.
6. **Advanced agents:** ingestion, multimodal, embeddings/reranking, HITL, action bridge và cost optimizer.

Không bật cả 21 vai trò ngay từ đầu. Ưu tiên Router, Task Decomposer, RAG/Knowledge và Validator. Task Decomposer hiện ở mức PARTIAL nhờ playbook planner; Router, RAG/Knowledge và Validator có các nền tảng component nhưng chưa phải dịch vụ end-to-end.
