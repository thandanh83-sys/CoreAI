# OpenMind — Master Assistant Product & Engineering Blueprint

## Mục tiêu

Chuyển repository OpenMind thành một trợ lý AI cá nhân có thể vận hành được, dùng lại các thành phần first-party đã có thay vì viết lại hệ thống. Sản phẩm ưu tiên Web trước, sau đó mở rộng CLI và mobile bằng cùng một request contract.

## Baseline đã xác minh

- Repository: `thandanh83-sys/OpenMind`, nhánh mặc định `main`.
- Baseline branch audit trước các bổ sung trợ lý: 69 runtime descriptors, 68 enabled; 9 bot blueprints. Các số này mô tả catalog, không chứng minh tất cả component đã được load hoặc deployed.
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
| Memory | ConversationContextMemory (bounded in-memory context), UnifiedMemory (append-only file-backed fact ledger), VersionedStateStore | Multi-user durable deployment, retention/export/delete API, semantic retrieval integration |
| Knowledge | LocalTextSearch, KnowledgeGraph, Vietnamese Literature, VectorSimilarityIndex, DocumentRagPipeline | Host embedding provider and durable vector-store adapter; RAG evaluation and citation quality |
| Tools | CapabilityRuntime, playbooks, workflow graph, HostAgent, McpToolBridge | Host-configured MCP stdio transport, reviewed tool schemas, sandboxed server process, approval and audit integration |
| Multimodal | MediaCapabilityRouter, MultimodalAdapterRegistry, authenticated asset upload, OpenAI-compatible media adapters, LocalSpeechAdapter | Install local Whisper/Piper binaries and models; connect host media router; add wake-word only after privacy review |
| Security | Validator, ingress proxy, scope router, safety invariants, audit | Auth provider, tenant isolation, rate/quotas, DLP, security test |
| Frontend | Static landing page and dark assistant workspace; chat, image/document attachments and push-to-talk client | Persistent cloud history, streaming response UI, browser tests and host-specific auth polish |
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
- Ingestion tài liệu với MIME validation, size limits, malware scanning và provenance; DocumentRagPipeline is implemented but production vector persistence and ingestion scanning remain host responsibilities.
- Retrieval có trích nguồn, ranking/evaluation; vector search chỉ thêm khi benchmark chứng minh lợi ích.

### P4 — Agent & tools
- Bật agent từng cái sau khi contract/eval/readiness pass.
- Tool allowlist, read/write classification, sandbox, approval cho write/external actions; McpToolBridge requires a separately supplied MCP transport and must be wired into the host capability registry.
- Agent collaboration có hop/concurrency/deadline budgets.

### P5 — Multimodal
- Image/document/audio adapters chỉ bật khi host lưu asset theo owner/tenant.
- Voice input/output, streaming và cancellation có test thực tế; push-to-talk client and local STT/TTS adapter are present but require host wiring and local model acceptance.
- UI luôn thể hiện modality chưa cấu hình thay vì giả lập hỗ trợ.

### P5 — Speech, attachments & RAG foundation (implemented on feature branch)
- Web workspace supports push-to-talk audio upload and image/document asset upload through authenticated `POST /v1/assets`.
- LocalSpeechAdapter wraps host-installed Whisper.cpp and Piper binaries using absolute paths, no shell, bounded process time/output and temporary-file cleanup. The host template can register these adapters with MediaCapabilityRouter; the assistant requests audio output and plays it through authenticated owner-scoped asset retrieval. It remains disabled until the host installs models.
- DocumentRagPipeline provides bounded chunking, injected embeddings, tenant-scoped vector retrieval, source metadata and document removal. The included VectorSimilarityIndex adapter is in-memory; production persistence requires a host vector-store implementation.
- MCP Tool Bridge provides discovery and invocation over a host-owned MCP transport, explicit allowlists, local read/write policies, authorization, approval for write tools and per-request budgets. It is not a standalone MCP transport or arbitrary shell executor.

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
