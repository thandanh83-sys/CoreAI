# OpenMind — Master Assistant Product & Engineering Blueprint

## Mục tiêu

Chuyển repository OpenMind thành một trợ lý AI cá nhân có thể vận hành được, dùng lại các thành phần first-party đã có thay vì viết lại hệ thống. Sản phẩm ưu tiên Web trước, sau đó mở rộng CLI và mobile bằng cùng một request contract.

## Baseline đã xác minh

- Repository: `thandanh83-sys/OpenMind`, nhánh mặc định `main`.
- Cây mã nguồn tại thời điểm audit: 1.541 mục.
- Lõi ứng dụng: `library/agent_systems/generative_runtime/`.
- HTTP boundary: `library/adapters/generative_runtime/server.js`, gồm `POST /v1/requests`, upload asset có xác thực và health endpoints.
- Request contract: `schemas/platform-request-envelope.schema.json`.
- Provider routing và CLI: `library/data_and_model_adapters/model_provider_router/`.
- Agent/Bot: `library/agent_systems/registry.js`, `unified_bot_runtime/`, `HostAgent`, `MasterCouncil`.
- Tri thức: `library/knowledge_systems/`, gồm Vietnamese Literature knowledge/specialists và local retrieval.
- Memory: `library/memory_systems/`, gồm conversation context memory và unified memory.
- Governance: platform validator, ScopeRouter, SafetyInvariantChecker, HostAgent, AuditLogger và plan approval.
- Website hiện tại là static GitHub Pages: `index.html`, `css/openmind.css`, `js/main.js`. Trang này không tự chạy model.
- Runtime yêu cầu host adapter đáng tin cậy; provider, xác thực, audit dùng chung, lưu trữ và các quyền host phải được cấu hình riêng.

## Phân lớp mục tiêu

1. **Client layer** — Web workspace trước; sau đó CLI/mobile. Client chỉ gửi request envelope và hiển thị trạng thái.
2. **Ingress & identity** — HTTP boundary, xác thực host, tenant binding, validation, quota, deadline, idempotency.
3. **Assistant orchestration** — GenerativeRuntime → UnifiedRuntime → MasterCouncil/AgentRegistry → specialist/bot dispatch.
4. **Model & modality** — ModelProviderRouter, OpenAI-compatible adapter, optional speech/image/document adapters. Không đưa credential xuống client.
5. **Knowledge & memory** — retrieval có provenance, conversation context, user memory với scope/retention/deletion policy.
6. **Governance & execution** — default deny; mọi side effect qua HostAgent, authorization, policy, approval verifier và audit.
7. **Operations** — PostgreSQL/shared audit, durable jobs khi cần, health/readiness, metrics, tracing, backup/recovery.

## Phân loại thành phần trong repo

| Miền | Tài sản hiện có | Việc cần hoàn thiện |
|---|---|---|
| Generative runtime | Composition root, generate/reply/plan/run, unified ingress | Smoke test với provider thật, response contract ổn định |
| Provider | ModelProviderRouter, OpenAI-compatible provider, Ollama CLI config | Cấu hình host, secret injection, timeout/cancellation/fallback policy |
| Agents & bots | AgentRegistry, MasterCouncil, UnifiedBotRuntime, manifests | Capability readiness, eval cho từng agent, không tự cấp quyền |
| Memory | ConversationContextMemory, UnifiedMemory, provenance ledger | Persistent user-scoped store, retention, export/delete workflows |
| Knowledge | LocalTextSearch, KnowledgeGraph, Vietnamese Literature | Ingestion pipeline, source trust, optional embeddings/vector retrieval, evaluation |
| Tools | Capabilities, playbooks, workflow graph, HostAgent | Chỉ bật tool có schema, permission, sandbox và audit |
| Multimodal | MediaCapabilityRouter, upload/store contracts, adapters | Chỉ công bố modality đã cấu hình và test trên host |
| Security | Validator, ingress proxy, scope router, safety invariants, audit | Auth provider, tenant isolation, rate/quotas, DLP, security test |
| Frontend | Static landing page | Assistant workspace, API integration, loading/error/empty states |
| Deployment | Deploy templates/docs | Host adapter cụ thể, env/secrets, database migrations, production runbook |

## Lộ trình phát triển

### P0 — Audit & contracts
- Giữ `OpenMindGenerativeRuntime` làm composition root.
- Chuẩn hóa error/response envelope, request IDs, deadlines và session scoping.
- Viết integration tests cho reply qua HTTP boundary.
- Tách rõ capability ACTIVE, PARTIAL, REFERENCE_ONLY, NOT_CONFIGURED.

### P1 — Web assistant MVP
- Dark workspace responsive, sidebar, new chat, chat stream, model/connection status, settings.
- Gửi `generative.reply` qua `POST /v1/requests` theo JSON Schema hiện có.
- Dùng host session cookie; không lưu bearer/API keys trong localStorage.
- History MVP chỉ trong sessionStorage; chưa tuyên bố là persistent cloud memory.
- Hiển thị lỗi rõ ràng khi auth/provider/audit/API chưa sẵn sàng.

### P2 — Host integration
- Tạo host adapter triển khai thật: authenticate, checkReady, provider, shared audit, storage.
- Cấu hình HTTPS, CORS allowlist, cookie Secure/HttpOnly/SameSite phù hợp.
- Không cho phép browser cung cấp trusted principal hoặc plan approval.
- Smoke tests với provider thật và test readiness fail-closed.

### P3 — Memory & knowledge
- Lưu session/user memory theo tenant scope; cho phép export và xóa theo policy.
- Ingestion tài liệu với MIME validation, size limits, malware scanning và provenance.
- Retrieval có trích nguồn, ranking/evaluation; vector search chỉ thêm khi benchmark chứng minh lợi ích.

### P4 — Agent & tools
- Bật agent từng cái sau khi contract/eval/readiness pass.
- Tool allowlist, read/write classification, sandbox, approval cho write/external actions.
- Agent collaboration có hop/concurrency/deadline budgets.

### P5 — Multimodal
- Image/document/audio adapters chỉ bật khi host lưu asset theo owner/tenant.
- Voice input/output, streaming và cancellation có test thực tế.
- UI luôn thể hiện modality chưa cấu hình thay vì giả lập hỗ trợ.

### P6 — Production hardening
- Shared PostgreSQL audit and data persistence, backups, migrations.
- Metrics/traces, alerting, load tests, incident runbooks.
- Tenant isolation, privacy controls, rate limits, retention, disaster recovery.

### P7 — Controlled evolution
- Benchmark regression cho model, retrieval và agents.
- SkillForge/candidate promotion chỉ sau review, security test và explicit approval.
- Không cho agent tự sửa runtime production hoặc tự cấp capability.

## API contract cho Web client

Web client gửi:
- `POST /v1/requests`
- `source: "web"`
- `task.intent: "generative.reply"`
- `input.parts: [{ type: "text", text, language? }]`
- `session.sessionId` ổn định theo phiên
- `actor` chỉ là claim client; server phải xác thực principal và kiểm tra khớp.
- Auth bằng host-managed cookie hoặc header do host inject; không lưu secret trong repo/browser storage.

Health:
- `GET /health/live`
- `GET /health/ready` — ready chỉ khi host adapter xác nhận mọi dependency bắt buộc.

## Tiêu chí hoàn thành MVP

- Người dùng mở workspace, cấu hình API endpoint và ID đã xác thực, gửi tin nhắn và nhận câu trả lời thật từ provider.
- Provider/API down: UI báo lỗi rõ, không hiển thị câu trả lời giả.
- 401/403/429/503 có trạng thái dễ hiểu.
- Session cô lập theo authenticated principal và tenant do server quyết định.
- Không có credential trong frontend bundle, localStorage, Git hoặc logs.
- CI kiểm tra schema, frontend syntax và integration path.
- README phân biệt static site, local MVP và production deployment.

## Rủi ro và giới hạn

- GitHub Pages chỉ host static files; không chạy Node server, model hoặc database.
- CORS và cookie policy cần host triển khai cấu hình theo domain thực.
- Conversation memory hiện có thành phần in-memory; không được gọi là durable memory.
- OM-0 là nghiên cứu từ random initialization, không được xem là model production.
- Catalog/source snapshots không đồng nghĩa adapter đã hoạt động.
