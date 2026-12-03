# OpenMind — Lộ trình học tập và bản đồ catalog mở rộng

> **Mục tiêu:** học OpenMind theo một trục kỹ thuật có chiều sâu, không đọc tuần tự mọi danh mục 200 mục và không nhầm tài liệu tham khảo với phần mềm đã triển khai.

- Tình trạng được đối chiếu tại commit `main (2026-12-01)` (2026-11-29).
- Đây là **trang điều hướng và lộ trình học**, không thay thế manifest, schema, test, catalog chi tiết hoặc source review gốc.
- Nguyên tắc: **học một luồng end-to-end trước; chỉ mở rộng theo một nhánh có nhu cầu cụ thể.**

## 1. Bản chất OpenMind và mức độ hiện tại

OpenMind hiện là **nền tảng nghiên cứu và thư viện component Node.js/ESM**, không phải một dịch vụ AI đa nền tảng đã triển khai hoàn chỉnh.

| Lớp | Hiện có | Không nên suy diễn thành |
|---|---|---|
| `library/` | 68 component enabled qua manifest; 6 manifest Agent | 68 hệ thống production-ready hoặc 6 LLM tự vận hành |
| `CATALOG/` | Registry phát hiện, taxonomy, roadmap, gap analysis và danh mục tham khảo | Mã nguồn runtime hoặc bằng chứng implementation |
| `sources/` | Source snapshots, submodule và tree index có provenance | Dependency được tự động nạp/chạy hoặc nội dung đã được audit từng dòng |
| `docs/` | Kiến trúc hiện tại, quyết định, lộ trình và giới hạn | Cam kết rằng các giai đoạn tương lai đã được xây xong |

Ở baseline đã rà soát, Git tree có 1,030 file blobs, 64 submodule gitlinks và 1,480 recursive tree entries trỏ tới source submodules. Các submodule là kho tham khảo tách biệt. Catalog phát hiện báo cáo 69 component descriptors (68 enabled, 1 disabled) và 6 Agent manifests.

**Điểm kỹ thuật cần nhớ:** phần lớn logic hiện có là component deterministic/provider-independent. Chưa xác minh có API Gateway production, dịch vụ authentication, durable distributed workflow supervisor, shared database, live model-provider adapter, vector database, multimodal ingestion service hoặc mobile client adapter đang hoạt động. ModelProviderRouter chọn adapter do host inject; nó không tự gọi API mô hình.

**Phạm vi hiện tại:** OpenMind chỉ phát triển luồng AI văn bản. Âm thanh, hình ảnh và video đang **FROZEN**; mọi dòng roadmap/catalog về các modality này chỉ là tài liệu tham chiếu và không phải hạng mục triển khai hiện tại.

## 2. Thứ tự đọc khuyến nghị

### Bước 0 — Hiểu ranh giới repository

Đọc theo thứ tự:

1. [README](../README.md) — mục tiêu và bản đồ thư mục.
2. [Architecture Overview](OPENMIND_OVERVIEW.md) — những gì đang có trong `library/`.
3. [Library Architecture](LIBRARY_ARCHITECTURE.md) — ranh giới source/archive và runtime.
4. [Adding Components](ADDING_COMPONENTS.md) — manifest, registry, test và điều kiện bật component.
5. [Implementation Roadmap](OPENMIND_IMPLEMENTATION_ROADMAP.md) — khoảng cách giữa nền tảng hiện tại và hệ thống đích.

Đừng bắt đầu bằng cách đọc các tree index, 200 platform, 200 proxy hoặc toàn bộ source submodule. Chúng không phải giáo trình tuyến tính.

### Bước 1 — Học luồng component cơ bản

- Manifest và schema: `library/<category>/<component>/component.json`, [component schema](../library/component.schema.json).
- Registry: `library/core_systems/component_registry.js` và `library/agent_systems/registry.js`.
- Catalog phát hiện: [discovered components](../CATALOG/discovered-components.json) và [discovered agents](../CATALOG/discovered-agents.json). Đây là output sinh từ manifest, không phải nguồn sự thật độc lập.
- Lệnh kiểm tra: `npm --prefix library run catalog:build` và `npm --prefix library test`.

Mục tiêu của bước này là hiểu vì sao một component được phát hiện, được bật, có thể được nạp trong runtime nào và cần gì để được xem là sẵn sàng.

### Bước 2 — Theo một request từ đầu tới cuối

Học các lớp đúng thứ tự, không học từng component rời rạc:

| Thứ tự | Trách nhiệm | Thành phần / hợp đồng | Giới hạn hiện tại |
|---:|---|---|---|
| 1 | Request contract | `schemas/platform-request-envelope.schema.json`, `PlatformRequestValidator` | Validator không thay thế authentication/API Gateway |
| 2 | Intent và dispatch | `IntentClassifier`, AgentRegistry, `AgentPipelineOrchestrator` | Intent matching có tính deterministic; orchestrator không phải distributed supervisor |
| 3 | Chọn kế hoạch | `TaskPlaybookPlanner`, `playbooks/` | Chọn playbook đã duyệt và kiểm tra DAG; không tự tạo kế hoạch LLM |
| 4 | Thực thi | `HostAgent`, `WorkflowGraphEngine` | Chạy cục bộ với handler/policy do host inject; chưa có durable distributed jobs |
| 5 | Tri thức | `JSONContentRegistry`, `CachedJsonDataHub`, `LocalTextSearch`, `KnowledgeGraph`, `LocalKnowledgeAgent` | Search hiện tại là lexical; graph là quan hệ tường minh; chưa phải vector RAG |
| 6 | Kiểm tra kết quả | `AgentContractBuilder`, Prompt Linter, `SourceSpanAligner`, các validator | Là các quality gate có phạm vi rõ; không phải bộ phát hiện mọi hallucination |
| 7 | Lưu trạng thái | `VersionedStateStore`, memory systems, `ExperienceArchive`, `UnifiedMemory` | Local, bounded/scoped; chưa có distributed memory service |
| 8 | Governance | `ScopeRouter`, `SafetyInvariantChecker`, `AuditLogger` | Nền tảng policy/audit cục bộ; không thay thế auth, sandbox hoặc immutable remote audit |
| 9 | Đánh giá | benchmark registry, `EvolutionEngine`, `SkillForge` | So sánh và đề xuất; không tự sinh code, sửa repo hoặc publish kỹ năng |

Đọc [Duplicate Audit](../CATALOG/duplicates.json) khi gặp các tên gần nhau. Ba lớp AgentPipelineOrchestrator, WorkflowGraphEngine và SequenceScheduler có trách nhiệm khác nhau; EventBus và RequestResponseBus cũng là hai pattern bổ trợ, không nên gộp.

### Bước 3 — Hoàn thành một vertical slice nhỏ

Mục tiêu đầu tiên nên là:

```text
CLI/Web
  → authenticated local gateway (cần triển khai)
  → PlatformRequestValidator
  → một playbook đã duyệt
  → HostAgent / WorkflowGraphEngine
  → local retrieval
  → evidence/output validation
  → response
```

Gateway trong sơ đồ là phần cần xây, không phải component đã được xác minh tồn tại. Giữ phạm vi một workflow, một nhóm dữ liệu và một loại output. Chạy unit tests, integration tests và CI trước khi thêm provider, vector search hoặc client mobile.

## 3. Bản đồ toàn bộ nhóm mở rộng

Các catalog dưới đây khác nhau về mục đích. **Không cộng chúng thành một danh sách component và không học cả nghìn mục theo thứ tự số.**

| Nhóm / file chuẩn | Quy mô và trạng thái đã kiểm tra | Cách sử dụng |
|---|---|---|
| [Expanded capabilities](../CATALOG/expanded-capabilities.json) | 200 capability, 7 nhóm; 125 `PARTIAL_FOUNDATION`, 75 `NOT_IMPLEMENTED` | Bản đồ khoảng trống năng lực. Chỉ tra nhóm gắn với use case đang xây |
| [Platform agent groups](../CATALOG/platform-agent-groups.json) + [roadmap](PLATFORM_AGENT_ROADMAP.md) | 21 vai trò mục tiêu, 6 nhóm | Định hướng vai trò tương lai; không phải 21 agent đang chạy |
| [GDScript helper modules](../CATALOG/gdscript-support-modules.json) | 200 mục, 8 nhóm: 8 `EXISTING_GDSCRIPT_SOURCE`, 61 `EXISTING_OPENMIND_CAPABILITY`, 131 `PLANNED_GODOT_NATIVE` | Chỉ học khi làm nhánh Godot. Không nhập GDScript vào Node.js registry |
| [Platform registry](../CATALOG/platform-registry.json) | 200 nền tảng, 8 nhóm; 194 mục `NOT_REVIEWED_IN_THIS_PASS` | Danh mục nhận diện công nghệ, không phải danh sách cài đặt/kết nối |
| [Proxy types](../CATALOG/proxy-types.json) | 200 loại; 31 `OPENMIND_SUPPORT_CAPABILITY_ONLY`, 144 `PROPOSED_ADAPTER_NOT_IMPLEMENTED`, 6 `RESTRICTED_REVIEW_REQUIRED`, 19 `PRIVILEGED_INFRASTRUCTURE_REVIEW` | Chỉ tra khi có yêu cầu gateway/network cụ thể và người sở hữu hạ tầng rõ ràng |
| [AI metadata fields](../CATALOG/ai-metadata-fields.json) | 200 trường; 196 internal, 3 sensitive, 1 restricted | Từ điển metadata tùy chọn; không có nghĩa tự bật thu thập hay lưu trữ |
| [HTML meta reference](../CATALOG/html-meta-reference.json) | 210 ví dụ đã tiếp nhận, chuẩn hóa thành 8 rule groups | Tham chiếu metadata web; không phải 210 component AI |
| [Integrated ecosystem registry](../CATALOG/integrated-ecosystem-registry.json) | Một điểm điều hướng nối platform, proxy, AI metadata và HTML metadata | Chỉ mục hợp nhất, không phải một runtime registry |
| [Resource taxonomy](../CATALOG/resource-taxonomy.json) | Nhãn phân loại đa chiều AI_TYPE / IND / SUB / USE | Dùng thống nhất nhãn; không phải mô hình suy luận |
| [Network profiles](../CATALOG/network-profiles.json) | Danh mục profile cấu hình và trạng thái review | Đọc cùng network profile audit; không phải proxy server đang chạy |

### 3.1 Các nguyên tắc chọn phần mở rộng

- **Expanded capabilities:** dùng nó để hỏi “đang thiếu gì?” chứ không dùng như danh sách phải làm hết. 125 mục có nền tảng liên quan không có nghĩa đã hoàn thành; 75 mục chưa có mapping cũng không mặc định phải xây.
- **GDScript:** 61 mục ánh xạ tới năng lực OpenMind hiện có không đồng nghĩa đã có bản GDScript tương ứng. Dùng adapter/parity tests nếu thật sự cần Godot native.
- **Platform registry:** chọn một nền tảng theo yêu cầu, chi phí, license, khả năng vận hành và security review. Không kết nối hàng loạt 200 nền tảng.
- **Proxy catalog:** 31 mục chỉ cho biết có capability hỗ trợ liên quan; không có nghĩa proxy runtime đã tồn tại. Các mục restricted/privileged không phải bài tập triển khai mặc định.
- **AI metadata:** chỉ thêm field khi một contract cụ thể cần nó. Phân loại sensitive/restricted trước khi ghi dữ liệu.
- **HTML metadata:** tách metadata HTML khỏi HTTP security headers như CSP; xem [HTML Metadata Policy](HTML_METADATA_POLICY.md).

## 4. Chọn một nhánh chuyên sâu sau khi nắm core

Chỉ chọn **một nhánh** cho mỗi mục tiêu phát triển:

| Nhánh | Điểm bắt đầu | Sau đó mới đọc |
|---|---|---|
| Agent orchestration / multi-agent | `HostAgent`, `TaskPlaybookPlanner`, `WorkflowGraphEngine` | [Platform Agent Roadmap](PLATFORM_AGENT_ROADMAP.md), 21 vai trò mục tiêu |
| Knowledge / RAG / memory | `LocalTextSearch`, `KnowledgeGraph`, `UnifiedMemory`, `ExperienceArchive` | Knowledge, Search & Advanced Memory trong expanded capabilities; chỉ sau đó mới đánh giá embeddings/reranking |
| Prompt quality / grounding | `AgentContractBuilder`, Prompt Linter, `SourceSpanAligner` | [Prompt Quality Source Review](PROMPT_QUALITY_SOURCE_REVIEW.md), benchmark và evaluation contracts |
| Multimodal ingestion | FROZEN — không triển khai trong phạm vi hiện tại | Audio/image/video không thuộc roadmap active; chỉ xem xét lại bằng quyết định phạm vi riêng |
| Godot / GDScript | [GDScript architecture](GDSCRIPT_MODULE_ARCHITECTURE.md) | 200 helper catalog; chọn các helper cần thiết cho game/runtime riêng |
| Provider / platform integration | `ModelProviderRouter`, external adapter contract | [Unified Platform Architecture](UNIFIED_AI_PLATFORM_ARCHITECTURE.md), platform registry, config và provider terms |
| Gateway / network policy | [Proxy Architecture](PROXY_ARCHITECTURE.md), `NetworkPolicyAgent` | Chỉ một API gateway/reverse proxy hợp lệ sau identity, allowlist, secrets, audit và security review |
| Domain-specific AI | Game content validator, Vietnamese text/retrieval components | Source review tương ứng; chỉ trích xuất logic có thể tái sử dụng |

## 5. Bản đồ các file catalog và nguồn sự thật

| File | Vai trò đúng |
|---|---|
| `CATALOG/discovered-components.json`, `discovered-agents.json` | Output sinh từ manifest hiện hành; không sửa tay |
| `CATALOG/categories.json` | Phân nhóm component active từ discovered catalog |
| `CATALOG/index.json` | Chỉ mục tra cứu/liên kết catalog và tài liệu |
| `CATALOG/agents.json` | Metadata agent catalog; đối chiếu manifest trước khi kết luận trạng thái |
| `CATALOG/modules.json` | Ledger lịch sử 55 mục; có source-only/superseded, không phải inventory runtime |
| `CATALOG/dependencies.json` | Ghi chú dependency/adaptation từ nguồn; không đồng nghĩa dependency đã được cài |
| `CATALOG/duplicates.json` | Ranh giới giữa component có trách nhiệm gần nhau; hiện không ghi nhận exact duplicate cần xóa |
| `CATALOG/repositories.json` | Provenance repository, commit, license và import state |
| `sources/README.md`, `docs/IMPORT_STATUS.md` | Điều hướng source archive và trạng thái nhập |
| `docs/AI_DEVELOPMENT_LOG.md` | Nhật ký thay đổi theo commit, kết quả kiểm tra và giới hạn đã biết |

**Thứ tự ưu tiên khi thông tin không đồng nhất:**

1. Code, test và `component.json` hiện hành trong `library/` quyết định implementation thực.
2. `CATALOG/discovered-*.json` phản ánh kết quả generator tại lần build.
3. Catalog mở rộng mô tả taxonomy/gap/reference, không ghi đè implementation.
4. Roadmap mô tả mục tiêu chưa triển khai.
5. `sources/` giữ upstream code/tài liệu để nghiên cứu; không tự động nạp.

## 6. Không nên học hoặc triển khai theo cách này

- Không đọc tuần tự 200 expanded capabilities, 200 platform, 200 proxy, 200 metadata và 200 GDScript helpers như một giáo trình.
- Không cố triển khai đủ 21 vai trò agent trước khi có một workflow local chạy được.
- Không tạo thêm component chỉ vì catalog có một mục tương tự; tra `CATALOG/duplicates.json` và component manifests trước.
- Không port 61 năng lực JavaScript sang GDScript nếu không có nhu cầu chạy trong Godot.
- Không xem platform/proxy/source catalog là kết nối, server hoặc adapter đang hoạt động.
- Không đọc toàn bộ source submodule khi chỉ cần một chức năng; bắt đầu từ source review, license, commit pin và cây thư mục cần thiết.
- Không đánh dấu READY/production chỉ vì manifest enabled hoặc CI catalog pass.

## 7. Điều kiện để mở một nhánh mới

Trước khi thêm component, adapter hoặc catalog entry, cần có:

1. Một use case cụ thể và tiêu chí kết quả.
2. Mapping tới component hiện có; giải thích vì sao không tái sử dụng được.
3. Một owner/capability rõ, input-output contract và error behavior.
4. Dependency, license/provenance, dữ liệu nhạy cảm và side effects được xem xét.
5. Unit/integration tests cho lỗi, timeout, cancellation và quyền truy cập.
6. CI xanh, cập nhật docs và trạng thái đúng với mức triển khai thực tế.

**Quy tắc học tập cuối cùng:** hoàn thành một luồng nhỏ, kiểm thử được, giải thích được từng ranh giới; sau đó mới mở nhánh kế tiếp. Số lượng catalog lớn không phải mục tiêu học tập.


## 200 vai trò agent tương lai

Xem [Future Agent Role Expansion](FUTURE_AGENT_ROLE_EXPANSION.md) và [catalog JSON](../CATALOG/future-agent-roles.json). Đây là 200 đề xuất được liên kết với 21 vai trò nền, không phải agent runtime. Học nhóm nền trước, sau đó chọn một domain; không triển khai hoặc học tuần tự toàn bộ danh sách.


## Bản đồ tổng thể và định hướng

Đọc [Master Architecture Map & Development Direction](OPENMIND_RUNTIME_ARCHITECTURE.md) để nắm toàn bộ miền năng lực, quan hệ cộng tác và thứ tự phát triển khuyến nghị.
