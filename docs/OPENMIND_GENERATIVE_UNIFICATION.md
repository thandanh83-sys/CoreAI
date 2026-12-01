# OpenMind — Generative Runtime hợp nhất

**Trạng thái:** Generative runtime đã tích hợp trực tiếp với UnifiedBotRuntime và kho tri thức Văn Hiến đã chuẩn hóa.

## Luồng thực thi

```text
Client / API / CLI
  -> OpenMindGenerativeRuntime
       |-> catalog search (read-only)
       |-> UnifiedBotRuntime (9 first-party bots)
       |     |-> local task handlers
       |     |-> bounded bot-to-bot collaboration
       |     |-> per-bot history + events
       |-> VietnameseLiteratureKnowledge
       |     |-> author/work search + graph
       |     |-> literary dictionaries + theory
       |     |-> 11 literary specialist handlers
       |-> GenerativeConversation
              -> GenerativeAI
                    -> ModelProviderRouter
                          -> configured provider / OM-0 endpoint
  -> Master Council / planning / output normalization
```

## Trạng thái thực tế

- 9 bot handler đã được đăng ký và có thể nhận tác vụ độc lập.
- Local fallback hỗ trợ intake, lập dàn ý, text review, triage và truy xuất tri thức.
- Model-based generation hoạt động khi GenerativeConversation và provider được cấu hình; việc tạo service không chứng minh endpoint đã kết nối.
- Bot collaboration có giới hạn song song, số lần ủy thác, timeout và policy.
- Voice và multimodal cần adapter audio/vision/video; không tự nhận đã xử lý modality nếu adapter chưa có.
- Software Engineer hiện là read-only; ghi file, shell và test runner cần sandbox tool cùng approval.
- Robotics Researcher chỉ nghiên cứu/mô phỏng ngoại tuyến; không điều khiển thiết bị vật lý.
- 11 chuyên gia Văn Hiến được hợp nhất thành các handler chuyên môn; dịch thuật cần provider. Phân tích thi pháp là heuristic và không chấm điểm tác phẩm.

## Văn Hiến

Dữ liệu tác giả, tác phẩm, thể loại, từ điển, lý thuyết, danh ngôn, biểu tượng, điển tích, Hán Việt và câu hỏi chiêm nghiệm đã được chuyển vào library/knowledge_systems/vietnamese_literature/data/. Runtime không phụ thuộc HTML/CSS, browser globals, localStorage hoặc service worker của ứng dụng nguồn.

## API chính

- runtime.runBot(input, { botId, sessionId, signal })
- runtime.collaborateBots({ from, botIds, input, signal })
- runtime.runProject({ goal, botIds, signal })
- runtime.runLiterarySpecialist({ specialistId, input, signal })
- runtime.getStatus() — tách trạng thái handler, provider, knowledge và master council.

Xem Unified Intelligence Runtime và chạy npm --prefix library/agent_systems test để kiểm tra.

## Platform ingress contract (implemented)

`OpenMindGenerativeRuntime.handlePlatformRequest(envelope, { principal, signal, planApproval })` is the application-level ingress adapter for the existing `PlatformRequestValidator` contract.

- Validates the complete request envelope and matches its actor/tenant to a trusted principal supplied by the host.
- Accepts synchronous requests containing text and host-resolved asset references. Asset-backed image/audio/video/document inputs are processed only when a matching MediaCapabilityRouter handler is registered; otherwise ingress returns an explicit unsupported status. Async dispatch still requires a queue adapter. Audio output requires both a registered TTS handler and host asset storage.
- Routes only the explicit intents `generative.reply`, `generative.plan` and `generative.execute`.
- `generative.execute` still requires the existing Master plan verifier, HostAgent authorization, capability policy and approval verifier. A request field cannot grant approval.
- Emits request lifecycle metadata through the injected Core EventBus. Prompt, response, asset content and credentials are not included in these events.
- Rejects expired deadlines and aborted requests before dispatch.

This is an application request-contract boundary, not a general-purpose egress proxy or firewall. A narrow authenticated loopback model gateway now exists at `library/adapters/model_gateway/`; it supports only Chat Completions and is not CONNECT/SOCKS/TLS interception. `CATALOG/proxy-types.json` remains a reference inventory. `PlatformAdapterRegistry` provides host-authenticated ingress bindings for web, CLI, iOS, Android and automation request sources, but native iOS/Android client applications and vendor SDK integrations are not included in this repository.

Run `node --test library/agent_systems/generative_runtime/tests/GenerativeRuntime.test.js` and `npm --prefix library/agent_systems test` to validate the ingress and agent subsystem.


## Runtime wiring audit — 2026-12-01

This section records the concrete implementation boundaries in the current repository. It does not promote catalog-only entries to active integrations.

### File-level composition map

| Layer | Active implementation | Contract / data passed | Boundary |
|---|---|---|---|
| Runtime composition | `library/agent_systems/generative_runtime/index.js` | Catalog objects, live registry, Core services, Master Council, conversation, knowledge, bot runtime | Application runtime; not an HTTP server or network proxy |
| Component loading | `library/core_systems/component_registry.js` | `CATALOG/index.json#runtime_components` descriptors -> validated manifest -> named module export | Loads enabled, indexed local components only; validates paths remain inside repository |
| Agent discovery | `library/agent_systems/registry.js` | Loaded agent `agentInfo`, capability -> method mapping | Live AgentRegistry is the executable capability source; source archives and reference catalogs are not executable |
| Master / meta | `library/agent_systems/agent_pipeline_orchestrator/index.js` | Goal + live capabilities -> generated plan DAG; council routes by specialist keywords | Plans are drafts until the injected plan verifier returns exactly true |
| Planning | `library/agent_systems/task_playbook_planner/index.js` | Intent + requested capability allowlist -> validated playbook DAG | Rejects unknown dependencies, duplicate IDs and cycles |
| Bot coordination | `library/agent_systems/unified_bot_runtime/index.js` | Bot ID + task payload + declared component IDs -> local capability, model response or bounded delegation | Per-bot capability allowlist; max depth 2, bounded parallelism/delegations/retries and timeout |
| Model routing | `library/data_and_model_adapters/model_provider_router/router.js`, `openai-compatible-provider.js` | Operation, model and required capabilities -> one explicitly registered provider; explicit `probe()` -> endpoint/model readiness | No automatic provider failover; probe reachability is separate from model availability |
| Model gateway | `library/adapters/model_gateway/index.js`, `server.js` | Authenticated loopback Chat Completions -> ModelProviderRouter -> one configured provider | Requires host-managed bearer secret and authorization callback; no arbitrary upstream URL, CONNECT or remote bind |
| Platform ingress | `library/adapters/platform_request_adapter/index.js` | Source-specific host authenticator -> trusted principal -> `handlePlatformRequest()` | Host must provide authenticators; native mobile apps are not present |
| Media routing | `library/data_and_model_adapters/media_capability_router/index.js` | Opaque asset ref -> tenant-aware host asset resolver -> explicit image/audio/video/document handler | Host must provide storage, processor weights and per-tenant asset authorization |
| Generation | `library/data_and_model_adapters/model_provider_router/generative-ai.js` and `generative-conversation.js` | Prompt/messages + session + AbortSignal -> provider output and bounded session history | Provider errors and empty output remain failures |
| Local model | `library/foundation_models/om0_model.py`, `om0_training.py`, `om0_server.py`, `openmind_lm.py` | Owned/licensed corpus -> checkpoint -> strict checkpoint inspection -> loopback inference | The repository contains no trained checkpoint; `openmind_lm.py status` validates a checkpoint on the target host |
| Ingress validation | `library/validation_and_safety/platform_request_validator/index.js` | Versioned request envelope + host-authenticated principal | Rejects actor/tenant mismatch, unsupported properties, oversized payloads and invalid modality references |
| Execution gate | `library/agent_systems/host_agent/index.js` | Approved DAG + trusted principal + capability handlers/policies | Every step is authorized before execution; write/approval steps require a trusted approval verifier |
| Scope / safety / audit | `library/governance/scope_router/index.js`, `safety_invariant_checker/index.js`, `audit_logger/index.js` | Scope decisions, declarative invariants and allowlisted audit metadata | ScopeRouter is default-deny; safety checker is preflight, not an OS sandbox; audit hash chain is not a signature |
| Output | `library/output_processing/response_normalizer/index.js` | Runtime result + language metadata -> normalized response | Normalization does not certify factual correctness |

### Request and execution sequence

1. A host authenticates the caller and supplies the trusted principal separately from the request envelope.
2. A registered `PlatformAdapterRegistry` source authenticator supplies the trusted principal. `handlePlatformRequest()` validates the envelope and matches actor and tenant identity. Only synchronous tasks are dispatched; media assets require a registered media handler.
3. `generative.reply` enters TextPreprocessor, catalog-grounded context construction and GenerativeConversation. If a bot is explicitly selected, the request is routed through that bot's runtime and declared capabilities.
4. `generative.plan` passes the goal and read-only catalog context to the Master Council. The planner can only use capabilities in the live AgentRegistry.
5. `generative.execute` asks the Master to create a fresh plan. The Master verifier must approve that exact plan; HostAgent then checks handler presence, explicit read/write policy, authorization for every step, scope policy when configured, and approval for write or approval-marked steps.
6. Results return through the runtime response contract. Lifecycle events contain request metadata, not prompt text, model output or credentials.

### Boundedness and fail-closed behavior

- Platform ingress rejects async tasks until a queue adapter exists. Asset references require a tenant-aware host resolver and a processor registered for the exact media type; no URL or filesystem path is accepted from the request envelope. Audio output requires a registered synthesis handler plus a host storage callback.
- Master plans are bounded by the plan creator's configured step limit; playbook DAG validation rejects cycles and unknown dependencies.
- Bot collaboration is bounded by configured parallelism, delegation count, depth, retry count and task timeout.
- Provider routing selects only registered providers matching operation/model/capabilities. There is no automatic fallback or retry in the provider router.
- Master execution defaults deny because the plan verifier and capability authorizer default to false. Missing handlers, capability policies, trusted principals or approval verifiers prevent execution.
- The HostAgent is not a general shell, browser or arbitrary-code executor. A capability handler must be injected by the host.

### Explicitly not deployed

- `CATALOG/proxy-types.json` is a 200-entry capability inventory. The implemented model gateway is a narrow loopback Chat Completions gateway, not a general reverse proxy, firewall, CONNECT/SOCKS proxy or TLS gateway.
- `CATALOG/platform-registry.json` is a 200-entry reference registry. Platform ingress bindings exist, but native iOS/Android clients, cloud/edge deployments and device integrations are not activated by catalog membership.
- The platform INI files remain inert examples; they are not loaded by the runtime.
- OM-0 has a loopback server and strict checkpoint inspection command, but the Git tree contains no trained checkpoint. Local training and inference readiness must be verified on the target host.
- Provider connectivity can now be probed with `npm --prefix library run ai:health`; GitHub CI cannot prove reachability of a model server running on a user's machine.

### Configuration source-of-truth correction

The live component loader reads `CATALOG/index.json#runtime_components`, not a directory scan of `component.json` files. The inert platform examples now name that source explicitly:
- `configs/platform/ai-platform.example.ini`: `registry-source = CATALOG/index.json`
- `configs/platform/agent-runtime.example.ini`: `source = catalog-index`

`scripts/validate-config-bundle.py` enforces this alignment and checks that the index contains `runtime_components` and `master_profiles`.

### Verification

The workflow run for commit `2508bf6d652e1f14bd2ca0d2c21dbdf70d9de534` completed successfully, including JavaScript tests, agent subsystem tests, catalog consistency, configuration bundle validation, platform/proxy catalog validation and OM-0 tests:
https://github.com/thandanh83-sys/OpenMind/actions/runs/46554960759


## New integration and verification commands

- Start the loopback model gateway after setting a host-managed secret: `OPENMIND_GATEWAY_TOKEN=<secret-at-least-32-characters> npm --prefix library run ai:gateway`.
- Probe the configured provider: `npm --prefix library run ai:health`.
- Validate the local OM-0 checkpoint before serving: `python library/foundation_models/openmind_lm.py status --checkpoint artifacts/openmind-om0.pt --device auto`.
- Connect media processors by constructing `MediaCapabilityRouter` with host asset resolver/storage callbacks and registering explicit handlers. The repository does not install model weights or media storage automatically.


## Canonical generative AI composition root

The canonical application entrypoint is now `OpenMindGenerativeRuntime` in `library/agent_systems/generative_runtime/`. New platform adapters should call `runtime.handle(envelope, { principal, signal })`; `handlePlatformRequest()` remains for compatibility. Trusted application callers may use `generate()`, `plan()`, `run()`, bot/specialist methods and read-only diagnostics. The runtime exposes `getArchitecture()` and includes the five-layer implementation map in `getStatus().architecture`.

The canonical architecture, component mapping, request flow and explicit implementation limits are documented in [OPENMIND_GENERATIVE_AI_ARCHITECTURE.md](OPENMIND_GENERATIVE_AI_ARCHITECTURE.md). This document remains the detailed integration and runtime-wiring audit; it is subordinate to that architecture decision.

The separate `library/agent_systems/unified_runtime/` engine remains independently testable and is not silently substituted for the existing generative request path. The current generative runtime composes the Master Council, live AgentRegistry, UnifiedBotRuntime, provider-backed conversation, knowledge/specialists and HostAgent governance path. Any future merger with the lower-level engine must retain one authenticated ingress and exact-plan approval binding; it must not create a second public request path or bypass HostAgent.
