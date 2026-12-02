# OpenMind — Repository Map

> **Branch:** `main` · **Snapshot base:** `f2b1f3ab91028d831e07144bc4611ffd99ed3a79` · **Generated:** 2026-12-02  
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
  GR --> UR["UnifiedRuntime · default governed request engine"]
  UR --> PROF["PlatformProfiler"]
  UR --> INGRESS_PROXY["IngressSecurityProxy"]
  UR <--> REG
  subgraph INTELLIGENCE["INTELLIGENCE PLANE · GENERATION & SPECIALISTS"]
    CONV["GenerativeConversation / GenerativeAI"]
    PROVIDER["ModelProviderRouter + configured provider"]
    KNOW["LocalTextSearch / KnowledgeGraph / Memory"]
    MEDIA["MediaCapabilityRouter + multimodal adapters"]
    SKILLS["Agent/Bot Skill + Prompt resources · approval-gated"]
  end
  UR <--> CONV
  CONV <--> PROVIDER
  UR <--> KNOW
  UR <--> MEDIA
  AG -->|"approved-only bundle in Agent handler payload"| SKILLS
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

- **Generative Runtime** ở `library/agent_systems/generative_runtime/` là canonical application entrypoint; nó tạo `UnifiedRuntime` mặc định và expose request `handle()` / `handlePlatformRequest()`.
- **HTTP/server adapter** ở `library/adapters/generative_runtime/`; xác thực danh tính và principal binding vẫn thuộc host boundary.
- **Unified Runtime** ở `library/agent_systems/unified_runtime/` được khởi tạo mặc định bởi `OpenMindGenerativeRuntime._createUnifiedRuntime()` và nhận `requestValidator`, `PlatformProfiler`, `IngressSecurityProxy`, Meta Orchestrator cùng các adapter được inject. `handlePlatformRequest()` chuyển request chuẩn qua `unifiedRuntime.handle()`.
- **Platform Profiler và IngressSecurityProxy** là các thành phần request-level được compose vào Unified Runtime; điều đó không tự chứng minh production deployment, external security review hoặc cấu hình host thực tế.
- **AgentRegistry** discovery Agent từ manifest/catalog. Agent handler là implementation; bot registry là hồ sơ task-bot và không đồng nhất với Agent manifest.

## 5. Agent, Bot, Skill, Prompt và chuyên gia dùng chung

Registry Agent quản lý **20 cặp Skill/Prompt** cho 5 Agent không phải bot; registry Bot quản lý thêm **9 cặp Skill/Prompt** riêng cho 9 task bot. Mỗi Agent trong chương trình nhận 10 shared + 2 specialty; mỗi task bot hiện có một Skill và một Prompt riêng, mỗi tài nguyên có ID độc lập. `native-bot-capabilities` bị loại khỏi chương trình competency Agent.

Các điểm vào:
- `ai/registry.json`: bản đồ điều hướng trung tâm, không phải runtime registry.
- `agents/registry.json`: trỏ đến catalog Agent có thẩm quyền.
- `experts/registry.json`: trỏ đến các chuyên gia dùng chung và capability nền.
- `library/agent_systems/registry.js`: facade tra cứu Agent và competency bundle.
- `library/agent_systems/registered_agent_competency_training/`: curriculum, registry, approval-gated Skill/Prompt loader, API và tests.
- `skills/agent-competencies/`: nội dung Skill của Agent thành phần.
- `prompts/agent-competencies/`: Prompt ghép một-một với Skill Agent.
- `skills/task-bots/<bot-id>/`: Skill riêng theo task bot.
- `prompts/task-bots/<bot-id>/`: Prompt riêng theo task bot.
- `agents/bots/skill-prompt-registry.json`: registry ghép cặp Skill/Prompt của task bot.

**Trạng thái hiện tại:** cả registry Agent và registry task-Bot đều là `DRAFT_REVIEW_REQUIRED`. `AgentRegistry` cung cấp API đọc bundle/checkpoint và đưa `skillPromptBundle` đã qua cổng phê duyệt vào payload của Agent handler. Registry/frontmatter còn ở trạng thái nháp thì runtime trả bundle rỗng, không tự nạp. `UnifiedBotRuntime` đã có `TaskBotSkillPromptLoader`: chỉ cặp có trạng thái registry + entry `APPROVED`/`ACTIVE`/`PUBLISHED`, đường dẫn hợp lệ và frontmatter khớp ID hai chiều mới được đưa vào system prompt sinh văn bản. Cặp nháp hiện tại vẫn không được nạp. Skill/Prompt là guidance, không phải fine-tuning hoặc bằng chứng model weights đã thay đổi; chúng cũng không cấp quyền tool hay side-effect.

**Ranh giới thực thể cần giữ rõ:**
- **Expert** là handler chuyên môn dùng chung, đăng ký qua `ExpertRegistry`; **shared capability** là hàm dùng lại được trong `library/capabilities/`, không phải một chuyên gia khác.
- **Specialized AI** là thuật toán/phân tích giới hạn miền trong `library/specialized_ai/`; **non-generative AI** là nhóm rule-based/classical ML trong `library/ai_systems/`.
- **Generative model** nằm ở miền model/weights trong `library/foundation_models/`; **ModelProviderRouter** chỉ chọn provider đã cấu hình; adapter là lớp tích hợp host/provider/platform/multimodal, không phải model hay Expert.
- Registry `experts/registry.json` hiện chỉ khai báo một mạng chuyên gia văn học với 11 domain keys; 10 handler có thể đăng ký khi không cấp conversation adapter, còn translation cần adapter. Đây là trạng thái theo test, không phải số service production.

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

Parent Git tree ghi nhận **64 submodule gitlink** trong `sources/`. Các tree index riêng hiện ghi nhận 159,481 tree entries, gồm 136,164 file paths và 23,317 directories; các file bên trong repository con không được tính vào inventory 1,060 tệp của parent. Đây là tree indexing, chưa phải full content/security review.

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
| Unified Runtime | Được Generative Runtime khởi tạo mặc định, xử lý request qua `unifiedRuntime.handle()`, kèm profiler và ingress-security controls | Không đồng nghĩa đã xác nhận production deployment/security acceptance |
| Agent/Skill/Prompt | 6 Agent manifests; 5 competency targets; 20 cặp Agent và 9 cặp task-bot Skill/Prompt; loader có approval/frontmatter gate | Các registry hiện vẫn là draft; không có fine-tuning hoặc quyền tool phát sinh từ Skill/Prompt |
| Bots | Có 9 task bot có handler đăng ký và UnifiedBotRuntime code | Không có nghĩa mọi bot đã được kích hoạt/vận hành |
| Platform/Proxy | Catalog tham chiếu và adapter foundations | Không phải 400 integration đang hoạt động |
| Multimodal | Router/registry/asset abstractions | Không phải mọi modality đã sẵn sàng |
| PostgreSQL Audit | Implementation, schema, CI/integration tests | Không phải xác nhận production security acceptance |
| Deployment | Compose, Docker, Caddy, migrations, scripts, templates | Cần secrets, identity, backup/restore, hardening và acceptance |

### Library audit — bằng chứng và giới hạn

- Có 72 tệp `component.json`; 69 manifest được index trong runtime catalog. Ba manifest adapter chưa được index: `model_gateway` và `multimodal_adapter_registry` đang disabled; `platform_request_adapter` cần host cung cấp runtime/authenticator nên được giữ ngoài auto-load.
- Recursive tree hiện có **89 thư mục module chứa `index.js`** và **97 tệp test**. 10 thư mục module không có test riêng tại chỗ: `library/expert_systems/`, `library/intelligence_architecture/` và tám miền con của `library/capabilities/`. Đây không phải 10 module “chưa được test”: aggregate suite `library/capabilities/tests/capabilities.test.js` trực tiếp import/kiểm tra cả tám capability, `ExpertRegistry`, `NonGenerativeAIRegistry` và `IntelligenceNetworkRegistry`.
- `CATALOG/duplicates.json` ghi nhận 10 nhóm trách nhiệm liền kề, không có active component duplicate cần xóa. Exact-blob scan có bốn nhóm (tám đường dẫn); giữ lại vì khác vai trò đóng gói, source/reference hoặc điều kiện license. Không xóa theo tên gần giống.
- Không gắn nhãn module nào là “không có người dùng” chỉ vì không thấy trong một registry. 334 file code chưa có dependency manifest được đánh dấu cần quét import; chưa có static-import graph đầy đủ để chứng minh mọi consumer hoặc kết luận orphan.
- Các điểm **chưa phải integration đang hoạt động** vẫn giữ trạng thái tham chiếu: 200 platform entries và 200 proxy entries không phải 400 adapter triển khai; model/provider và multimodal readiness tiếp tục phụ thuộc adapter/configuration/host.

## 9. Kiểm kê snapshot và cách tra cứu sâu

| Metric | Giá trị |
|---|---:|
| Parent-repository file blobs | 1,060 |
| Submodule gitlinks | 64 |
| Tracked files + submodule gitlinks | 1,124 |
| Recursive tree entries | 1,515 |
| Per-file architecture shards | 15 |

- **Đường dẫn/kích thước:** `CATALOG/repository-file-inventory.json`.
- **Vai trò, I/O, lifecycle và composability:** `CATALOG/file-architecture-map.json` và `CATALOG/file-architecture-map/files/part-*.json`.
- **Request architecture 5 lớp:** `docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md` và `docs/OPENMIND_UNIFIED_RUNTIME_HLD.md`.
- **Runtime/collaboration map:** `docs/OPENMIND_RUNTIME_ARCHITECTURE.md`.
- **Implementation audit/acceptance:** `docs/OPENMIND_REPOSITORY_AUDIT.md`, `docs/OPENMIND_PRODUCTION_ACCEPTANCE.md`, `docs/PRODUCTION_SECURITY_ACCEPTANCE.md`.

**Quy tắc bảo trì:** sau khi thêm/xóa/di chuyển file, build lại inventory và architecture shards trên đúng Git tree; không sửa tổng số thủ công. Blueprint, source-only, draft resource và production runtime phải được phân loại riêng.

Per-file catalog hiện có owner logic, provenance và dependency assessment cho đủ 1,060 file records. Owner không tuyên bố người chịu trách nhiệm khi repo chưa khai báo; provenance nguồn upstream chỉ được xác định từ manifest; dependency assessment phân biệt declared dependencies với composability. 324 file code chưa có manifest dependency metadata được gắn cờ cần quét import; chưa có direct-import scan được xác nhận.

Library test review: aggregate suite `library/capabilities/tests/capabilities.test.js` trực tiếp kiểm tra tám shared capabilities, `ExpertRegistry`, `NonGenerativeAIRegistry` và `IntelligenceNetworkRegistry`. Thiếu test folder đặt cạnh một số module không có nghĩa chúng chưa được test; dedicated module-local test coverage vẫn là hạng mục riêng cần nâng cấp.


## 10. Resource organization

- Sơ đồ thư mục chuẩn: [REPOSITORY_STRUCTURE.md](../REPOSITORY_STRUCTURE.md).
- Báo cáo quyết định dọn dẹp: [REPOSITORY_CLEANUP_AUDIT.md](REPOSITORY_CLEANUP_AUDIT.md).

- `agents/` giữ discovery pointers và Bot registry; các implementation Agent hiện vẫn ở `library/agent_systems/` vì component manifests/imports đang tham chiếu các đường dẫn này.
- `skills/agent-competencies/` giữ Skill cho Agent không phải Bot; `skills/task-bots/<bot-id>/` giữ một Skill riêng cho từng task bot. Không gộp nội dung Skill vào registry JSON.
- `prompts/agent-competencies/` giữ từng Prompt độc lập, liên kết một-một với Skill qua competency registry.
- `prompts/task-bots/<bot-id>/` giữ một Prompt riêng cho từng task bot; registry ghép cặp nằm tại `agents/bots/skill-prompt-registry.json`.
- `experts/` là discovery surface cho domain experts dùng chung. ExpertRegistry và handler vẫn ở `library/expert_systems/`; shared capabilities vẫn ở `library/capabilities/`.
- `ai/registry.json` chỉ nối các registry gốc. Không dùng nó làm nơi chứa tất cả prompt, skill hoặc code.

Snapshot đã đối chiếu với `main` tại commit `72f8456`: **1.035 parent blobs**, **64 submodule gitlinks**, **1.099 tracked entries**, **1.485 recursive tree entries** và **15 architecture shards**. Submodule internals không nằm trong số file parent repository.
