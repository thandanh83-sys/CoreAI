# OpenMind — Repository Map

> **Branch:** `main` · **Snapshot base:** `72f84565f5cfe4ef084662786291721625bec3fe` · **Generated:** 2026-12-01  
> Bản đồ tổng thể này giúp lần từ cấu trúc thư mục đến request flow, registry, runtime, dữ liệu và trạng thái triển khai. Đây là bản đồ repository, không khẳng định mọi thành phần đã được kết nối hoặc đang chạy production.

## 1. Bức tranh tổng thể

```mermaid
flowchart TB
  USER["Client / người dùng"] --> HOST["Host adapter / API boundary"]
  HOST --> INGRESS["PlatformRequestValidator + trusted principal"]
  INGRESS --> GR["OpenMindGenerativeRuntime.handle()"]
  subgraph CONTROL["CONTROL PLANE · DISCOVERY & ORCHESTRATION"]
    REG["AgentRegistry + Component Registry"]
    CAT["CATALOG manifests / schemas / indexes"]
    AG["6 registered Agent manifests"]
    BOT["UnifiedBotRuntime + 9 registered task bots"]
    REG <--> CAT
    REG --> AG
    REG --> BOT
  end
  GR <--> REG
  subgraph INTELLIGENCE["INTELLIGENCE PLANE · GENERATION & SPECIALISTS"]
    CONV["GenerativeConversation / GenerativeAI"]
    PROVIDER["ModelProviderRouter + configured provider"]
    KNOW["LocalTextSearch / KnowledgeGraph / Memory"]
    MEDIA["MediaCapabilityRouter + multimodal adapters"]
    SKILLS["30 Skill files + 31 Prompt files"]
  end
  GR <--> CONV
  CONV <--> PROVIDER
  GR <--> KNOW
  GR <--> MEDIA
  AG -. "draft guidance; host must load" .-> SKILLS
  BOT --> CONV
  GR --> RESULT["Answer or declarative plan"]
  RESULT --> GATE["Policy + approval verification"]
  GATE --> HOSTAGENT["HostAgent"]
  HOSTAGENT --> HANDLERS["Host-injected capability handlers"]
  HANDLERS --> OUT["Normalized result / execution status"]
  RESULT --> OUT
  subgraph GOVERNANCE["GOVERNANCE & AUDIT"]
    SAFETY["ScopeRouter / SafetyInvariantChecker"]
    AUDIT["AuditLogger + PostgreSQL Audit Ledger"]
  end
  GATE <--> SAFETY
  HOSTAGENT --> AUDIT
  OUT --> USER
  subgraph SEPARATE["SEPARATE / NOT THE DEFAULT REQUEST ROUTE"]
    UR["library/agent_systems/unified_runtime"]
    PROF["PlatformProfiler module"]
    UR --> PROF
  end
  GR -. "not yet a full replacement / automatic route" .-> UR
  SOURCES["sources/ · upstream snapshots + 64 submodule pins"]
  RESEARCH["Platform / Proxy reference catalogs"]
  SOURCES -. "research and provenance only" .-> CAT
  RESEARCH -. "reference-only until adapter integration" .-> CAT
```

Đường liền biểu thị quan hệ được khai báo trong mã/registry; đường nét đứt biểu thị liên hệ tham khảo hoặc ranh giới chưa được xác nhận là luồng runtime mặc định. Agent, bot, Skill và Prompt không tự có quyền gọi provider, network, file hoặc external write.

## 2. Bản đồ thư mục cấp repository

| Thư mục / tệp | Trách nhiệm | Cách hiểu đúng |
|---|---|---|
| `REPOSITORY_STRUCTURE.md` | Sơ đồ thư mục chuẩn và ranh giới tài nguyên | Tài liệu điều hướng; không phải runtime registry |
| `index.html`, `css/`, `js/`, `pages/`, `assets/` | Website giới thiệu OpenMind | Website tĩnh; không phải backend inference |
| `.github/workflows/` | CI và kiểm tra tự động | Workflow là bằng chứng kiểm thử, không tự chứng minh production |
| `CATALOG/` | Component, Agent, Bot, platform, proxy, schema, dependency, inventory và architecture map | Metadata/discovery; không đồng nghĩa mọi entry đã được tích hợp |
| `library/` | Mã nguồn native của OpenMind | Cần kiểm tra entrypoint, manifest, tests và dependencies |
| `agents/` | Chỉ mục Agent và registry Bot | Discovery index; implementation vẫn nằm trong `library/` để giữ tương thích |
| `agents/bots/` | Registry các bot composition | 9 task bot có handler đăng ký; capability và triển khai production vẫn có readiness gate |
| `ai/` | Bản đồ điều hướng trung tâm cho toàn bộ tài nguyên AI | Index trỏ đến registry gốc, không chứa implementation |
| `experts/` | Registry chuyên gia dùng chung | Chỉ mục domain expert; code riêng nằm trong `library/expert_systems/` |
| `skills/`, `prompts/` | Agent Skills, Bot Skills và Prompt riêng lẻ | Mỗi tài nguyên là một file; registry ghép cặp và index riêng |
| `knowledge/`, `playbooks/` | Tri thức chọn lọc và quy trình tác vụ | Cần provenance, scope và kiểm định |
| `schemas/`, `configs/` | Hợp đồng dữ liệu và cấu hình mẫu | Schema xác thực hình dạng; config mẫu không chứa quyền production |
| `deploy/` | Docker/Compose, Caddy, PostgreSQL, systemd, scripts và adapter templates | Bộ khung triển khai; cần secrets, preflight và security review |
| `docs/` | HLD, architecture, audit, acceptance và hướng dẫn | Đối chiếu code/tests trước khi kết luận triển khai |
| `experiments/`, `tools/`, `training-data/` | Thử nghiệm, benchmark, dữ liệu starter và đánh giá | Kết quả chỉ có phạm vi fixture/dataset tương ứng |
| `scripts/` | Build, validate và audit repository | Công cụ bảo trì/kiểm chứng |
| `sources/` | Snapshot nghiên cứu, upstream code và nguồn tham khảo | Source/archive; không tự động là native runtime |

### Các miền chính bên trong `library/`

| Miền | Vai trò |
|---|---|
| `agent_systems/` | AgentRegistry, Master Council, Generative Runtime, Unified Runtime, bot runtime, competency frameworks và orchestration |
| `core_systems/`, `capabilities/`, `intelligence_architecture/` | Context, event, coordination và capability nền |
| `data_and_model_adapters/`, `adapters/` | Provider, platform, media, multimodal và HTTP/server adapter |
| `knowledge_systems/`, `memory_systems/` | Local retrieval, knowledge graph, indexes, memory và state persistence |
| `reasoning_and_decision/`, `machine_learning/`, `specialized_ai/`, `expert_systems/` | Utility, planner, classifiers, recommender và AI chuyên biệt |
| `prompt_engineering/`, `validation_and_safety/`, `governance/` | Prompt Linter, contracts, policy, safety và audit |
| `foundation_models/` | OM-0 model/training/server và starter corpora |

## 3. Luồng request chuẩn

1. **Host ingress:** host/API adapter xác thực caller và cung cấp trusted principal; client payload không tự khai báo quyền.
2. **Validation:** PlatformRequestValidator kiểm tra envelope, actor/tenant binding, kích thước và loại request.
3. **Canonical entrypoint:** `OpenMindGenerativeRuntime.handle(envelope, options)` điều phối request ở tầng ứng dụng.
4. **Discovery & context:** AgentRegistry và Component Registry tra cứu Agent/capability; local knowledge, memory và context cung cấp dữ liệu theo scope.
5. **Intelligence:** GenerativeConversation gọi GenerativeAI và ModelProviderRouter khi provider đã cấu hình; specialist/bot path trả kết quả có cấu trúc.
6. **Planning & governance:** plan là đề xuất. Khi execution được yêu cầu, runtime kiểm tra plan digest/approval; policy, scope và safety phải qua gate.
7. **Execution boundary:** HostAgent chỉ gọi handler do host tin cậy inject sau khi kiểm tra capability, quyền và approval.
8. **Egress & audit:** ResponseNormalizer chuẩn hóa kết quả; lifecycle/audit lưu metadata có giới hạn, không mặc định lưu raw prompt, credential hay media.

```mermaid
flowchart LR
  A["Request"] --> B["Validate + bind principal"]
  B --> C["GenerativeRuntime.handle"]
  C --> D["Registry + context + specialist/model"]
  D --> E["Answer or plan proposal"]
  E --> F{"Execution requested?"}
  F -->|No| G["Normalize + return"]
  F -->|Yes| H["Verify digest + approval + policy"]
  H --> I["HostAgent"]
  I --> J["Host-injected handler"]
  J --> G
  G --> K["Bounded lifecycle / audit metadata"]
```

## 4. Ranh giới giữa các runtime

- **Generative Runtime** ở `library/agent_systems/generative_runtime/` là canonical application entrypoint hiện được tài liệu hóa cho request `handle()`.
- **HTTP/server adapter** ở `library/adapters/generative_runtime/`; xác thực danh tính và principal binding vẫn thuộc host boundary.
- **Unified Runtime** ở `library/agent_systems/unified_runtime/` vẫn là engine riêng. Có `index.js`, `platform-profiler.js` và tests không đồng nghĩa đã thay thế hoặc được gắn hoàn toàn vào đường request mặc định.
- **Platform Profiler** có module và test; mức tích hợp host, tính độc lập và production operation còn cần xác minh theo HLD/acceptance gates.
- **AgentRegistry** discovery Agent từ manifest/catalog. Agent handler là implementation; bot registry là hồ sơ task-bot và không đồng nhất với Agent manifest.

## 5. Agent, Bot, Skill, Prompt và chuyên gia dùng chung

Registry Agent quản lý **20 cặp Skill/Prompt** cho 5 Agent không phải bot; registry Bot quản lý thêm **9 cặp Skill/Prompt** riêng cho 9 task bot. Mỗi Agent trong chương trình nhận 10 shared + 2 specialty; mỗi task bot hiện có một Skill và một Prompt riêng, mỗi tài nguyên có ID độc lập. `native-bot-capabilities` bị loại khỏi chương trình competency Agent.

Các điểm vào:
- `ai/registry.json`: bản đồ điều hướng trung tâm, không phải runtime registry.
- `agents/registry.json`: trỏ đến catalog Agent có thẩm quyền.
- `experts/registry.json`: trỏ đến các chuyên gia dùng chung và capability nền.
- `library/agent_systems/registry.js`: facade tra cứu Agent và competency bundle.
- `library/agent_systems/registered_agent_competency_training/`: curriculum, registry, API và tests.
- `skills/agent-competencies/`: nội dung Skill của Agent thành phần.
- `prompts/agent-competencies/`: Prompt ghép một-một với Skill Agent.
- `skills/task-bots/<bot-id>/`: Skill riêng theo task bot.
- `prompts/task-bots/<bot-id>/`: Prompt riêng theo task bot.
- `agents/bots/skill-prompt-registry.json`: registry ghép cặp Skill/Prompt của task bot.

**Trạng thái:** `DRAFT_REVIEW_REQUIRED`. Registry có thể trả bundle nhưng host/orchestrator phải quyết định cách nạp, chọn phiên bản và áp dụng. Đây là guidance/evaluation framework, không phải fine-tuning hoặc bằng chứng model weights đã thay đổi.

## 6. Registry, nguồn và tích hợp

| Registry / nguồn | Snapshot | Ý nghĩa |
|---|---:|---|
| Component manifests được discovery | 69 (68 enabled, 1 disabled) | Khai báo component, không phải số process đang chạy |
| Registered Agent manifests | 6 | Gồm native bot-capability Agent; training áp dụng 5 Agent còn lại |
| Task-bot profiles | 9 | Registered task handlers; not proof of provider/tool deployment |
| Platform reference entries | 200 | Danh mục tham khảo; không phải 200 adapter hoạt động |
| Proxy reference entries | 200 | Cần adapter, policy và host config trước khi tích hợp |
| Future Agent role catalog | 200 | Role metadata; không tự được đăng ký |
| Expanded capability catalog | 200 | Capability reference; không phải toàn bộ implementation |

Parent Git tree ghi nhận **64 submodule gitlink** trong `sources/`. Các file bên trong repository con không được tính vào inventory của parent repository và cần lập inventory riêng nếu muốn audit sâu.

## 7. Provider, multimodal, model và audit

- **ModelProviderRouter:** chỉ dùng provider đã đăng ký/cấu hình. Endpoint, credential, network access và model availability phụ thuộc host environment; thiếu provider phải báo unavailable, không giả kết quả.
- **Multimodal:** MediaCapabilityRouter, media adapters, asset store và adapter registry cung cấp cấu trúc kết nối; từng modality/model vẫn cần adapter, quyền asset và cấu hình thực tế.
- **OM-0:** model code, tokenizer/training/server và starter corpus ở `library/foundation_models/` và `training-data/`. Trọng số khởi tạo ngẫu nhiên; có code huấn luyện không đồng nghĩa có pretrained model production.
- **Audit:** có local AuditLogger và PostgreSQL-backed ledger implementation với schema/integration tests. Ledger cần pool/DB/role do host cấp; điều này không khẳng định đã triển khai dịch vụ distributed ledger độc lập ở production.
- **External actions:** shell, network, database write, external publish và file mutation phải qua host-injected handlers, scope, authorization, approval và audit.

## 8. Maturity & review gates

| Khu vực | Hiện trạng có thể khẳng định | Không nên suy diễn |
|---|---|---|
| Generative Runtime | Có entrypoint, handler, registry integration và tests | Không mặc định có model/provider hoặc production traffic |
| Unified Runtime | Có engine riêng và các module/tests tương ứng | Chưa phải đường request mặc định thay thế Generative Runtime |
| Agent/Skill/Prompt | 6 Agent manifests; 5 competency targets; 20 cặp Agent và 9 cặp task-bot Skill/Prompt | Không phải model training hoặc tự động nạp mọi tài nguyên |
| Bots | Có 9 task bot có handler đăng ký và UnifiedBotRuntime code | Không có nghĩa mọi bot đã được kích hoạt/vận hành |
| Platform/Proxy | Catalog tham chiếu và adapter foundations | Không phải 400 integration đang hoạt động |
| Multimodal | Router/registry/asset abstractions | Không phải mọi modality đã sẵn sàng |
| PostgreSQL Audit | Implementation, schema, CI/integration tests | Không phải xác nhận production security acceptance |
| Deployment | Compose, Docker, Caddy, migrations, scripts, templates | Cần secrets, identity, backup/restore, hardening và acceptance |

## 9. Kiểm kê snapshot và cách tra cứu sâu

| Metric | Giá trị |
|---|---:|
| Parent-repository file blobs | 1,035 |
| Submodule gitlinks | 64 |
| Tracked files + submodule gitlinks | 1,099 |
| Recursive tree entries | 1,485 |
| Per-file architecture shards | 13 |

- **Đường dẫn/kích thước:** `CATALOG/repository-file-inventory.json`.
- **Vai trò, I/O, lifecycle và composability:** `CATALOG/file-architecture-map.json` và `CATALOG/file-architecture-map/files/part-*.json`.
- **Request architecture 5 lớp:** `docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md` và `docs/OPENMIND_UNIFIED_RUNTIME_HLD.md`.
- **Runtime/collaboration map:** `docs/OPENMIND_RUNTIME_ARCHITECTURE.md`.
- **Implementation audit/acceptance:** `docs/OPENMIND_REPOSITORY_AUDIT.md`, `docs/OPENMIND_PRODUCTION_ACCEPTANCE.md`, `docs/PRODUCTION_SECURITY_ACCEPTANCE.md`.

**Quy tắc bảo trì:** sau khi thêm/xóa/di chuyển file, build lại inventory và architecture shards trên đúng Git tree; không sửa tổng số thủ công. Blueprint, source-only, draft resource và production runtime phải được phân loại riêng.


## 10. Resource organization

- Sơ đồ thư mục chuẩn: [REPOSITORY_STRUCTURE.md](../REPOSITORY_STRUCTURE.md).
- Báo cáo quyết định dọn dẹp: [REPOSITORY_CLEANUP_AUDIT.md](REPOSITORY_CLEANUP_AUDIT.md).

- `agents/` giữ discovery pointers và Bot registry; các implementation Agent hiện vẫn ở `library/agent_systems/` vì component manifests/imports đang tham chiếu các đường dẫn này.
- `skills/agent-competencies/` giữ Skill cho Agent không phải Bot; `skills/task-bots/<bot-id>/` giữ một Skill riêng cho từng task bot. Không gộp nội dung Skill vào registry JSON.
- `prompts/agent-competencies/` giữ từng Prompt độc lập, liên kết một-một với Skill qua competency registry.
- `prompts/task-bots/<bot-id>/` giữ một Prompt riêng cho từng task bot; registry ghép cặp nằm tại `agents/bots/skill-prompt-registry.json`.
- `experts/` là discovery surface cho domain experts dùng chung. ExpertRegistry và handler vẫn ở `library/expert_systems/`; shared capabilities vẫn ở `library/capabilities/`.
- `ai/registry.json` chỉ nối các registry gốc. Không dùng nó làm nơi chứa tất cả prompt, skill hoặc code.

Snapshot đã đối chiếu với `main` tại commit `72f8456`: **1.035 parent blobs**, **64 submodule gitlinks**, **1.099 tracked entries**, **1.485 recursive tree entries** và **13 architecture shards**. Submodule internals không nằm trong số file parent repository.
