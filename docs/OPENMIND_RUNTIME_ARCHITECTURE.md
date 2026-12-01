# OpenMind — Runtime Architecture & Collaboration Map

 > **Normative HLD:** [OPENMIND_UNIFIED_RUNTIME_HLD.md](OPENMIND_UNIFIED_RUNTIME_HLD.md) là bản thiết kế chuẩn cho vòng đời request, 5 lớp trách nhiệm, governance và audit. Tài liệu này giữ vai trò bản đồ runtime/collaboration chi tiết và master map toàn hệ sinh thái; nếu có khác biệt về luồng xử lý chuẩn, ưu tiên HLD.

> **Purpose:** mô tả cách các thành phần OpenMind tiếp nhận yêu cầu, phối hợp, tổng hợp, kiểm định và trả kết quả; đồng thời phân biệt implementation hiện có với adapter/đích triển khai.

**Status baseline:** repository branch `main`, reviewed 2026-12-01. Đây là bản đồ kiến trúc logic, không phải tuyên bố rằng mọi node đều là service độc lập hoặc đang chạy trong production.

## 1. Nguyên tắc thiết kế

1. **Một luồng điều phối, nhiều năng lực chuyên biệt.** Generative Runtime là điểm vào hợp nhất; registry/catalog hỗ trợ discovery, còn orchestrator quyết định dispatch theo capability và policy.
2. **Cộng tác có điều phối.** Specialist, bot, knowledge và provider trao đổi qua contract/context do runtime cấp. Bot-to-bot delegation phải bounded; không tạo mesh tự do hoặc vòng lặp vô hạn.
3. **Candidate trước, kết quả sau.** Mỗi stage trả kết quả có cấu trúc, trạng thái và nguồn gốc. Synthesis hợp nhất kết quả; nó không biến một reference/catalog record thành bằng chứng runtime.
4. **Governance là gate, không phải trang trí.** Quyền, scope, safety invariant, approval và audit được kiểm tra trước khi capability có side effect được thực thi.
5. **Telemetry đi ngược, dữ liệu tác vụ đi xuôi.** Request/context/plan đi xuống luồng xử lý; result/status/trace và feedback đi ngược về orchestrator để điều chỉnh trong giới hạn.
6. **Fail closed ở ranh giới nhạy cảm.** Thiếu principal, policy, handler, approval verifier hoặc audit bắt buộc thì không được coi là đã thực thi thành công.

## 2. Sơ đồ tổng thể

Sơ đồ dùng luồng chính từ trên xuống, telemetry đi ngược lên, và các đường feedback/cộng tác nét đứt. Các đường nối thể hiện hợp đồng logic; chúng không khẳng định có network transport hay distributed service nếu repository chưa triển khai. Mũi tên xuống biểu thị propagation/ghi metadata; mũi tên lên biểu thị status và telemetry quay về node nguồn.

```mermaid
%%{init: {"flowchart": {"curve": "basis", "nodeSpacing": 34, "rankSpacing": 48}}}%%
flowchart TB
    U["USER PROMPT + EXECUTION CONTEXT<br/>request · intent · constraints · attachments"]
    IN["INGRESS BOUNDARY<br/>PlatformRequestValidator · host authentication adapter<br/>normalize · validate envelope · bind trusted principal"]
    PROF["HOST / PLATFORM PROFILE<br/>OS · runtime · resource budget · capability availability<br/><i>host-supplied telemetry; optional adapter</i>"]
    ORCH["GENERATIVE RUNTIME / META ORCHESTRATION<br/>catalog discovery · intent routing · context budget<br/>dispatch policy · timeout · cancellation · bounded delegation"]
    CAT["CATALOG & REGISTRY<br/>CATALOG/index.json · component registry<br/>agent manifests · bot blueprints · platform/proxy metadata<br/><i>discovery metadata, not proof of availability</i>"]

    subgraph WORKERS["SPECIALIST COLLABORATION PLANE"]
      direction LR
      SPEC["SPECIALIST / KNOWLEDGE<br/>retrieval · classify · verify · domain handlers<br/>LocalTextSearch · KnowledgeGraph · literature specialists"]
      BOTS["UNIFIED BOT RUNTIME<br/>registered bot handlers · bounded bot-to-bot delegation<br/>per-bot history · events · depth / timeout limits"]
      MODEL["MODEL & GENERATION ADAPTERS<br/>GenerativeConversation · GenerativeAI<br/>ModelProviderRouter · configured provider / OM-0 endpoint"]
      TOOLS["HOST-INJECTED CAPABILITIES<br/>reviewed playbooks · handlers · read/write policy<br/>WorkflowGraphEngine via HostAgent"]
      SPEC <-->|"bounded specialist ↔ bot handoff<br/>shared task context + structured results"| BOTS
      SPEC <-->|"evidence / generation context"| MODEL
      BOTS <-->|"delegated subtask / result event"| MODEL
    end

    FUSE["CONTEXT FUSION & GOAL SYNTHESIS<br/>deduplicate · rank · reconcile evidence<br/>Master Council / response normalization<br/>produce answer or declarative task DAG"]
    QA["GOVERNANCE & OUTPUT GATE<br/>schema / evidence checks · scope policy · safety invariants<br/>authorization · approval verification · audit metadata"]
    EXEC["CONTROLLED EXECUTION<br/>HostAgent + approved playbook + injected handler<br/>DAG dependencies · concurrency · timeout · retry · cancellation"]
    OUT["OUTPUT EGRESS<br/>normalized response · result status · provenance references"]
    LEDGER[("SHARED CONTEXT & AUDIT RECORD<br/>correlation / trace IDs · candidate references · stage status<br/>AuditLogger: append-only metadata + hash chain<br/><i>logical context contract; not a distributed store</i>")]

    U --> IN
    IN --> PROF
    PROF --> ORCH
    IN --> ORCH
    ORCH <--> CAT
    ORCH --> SPEC
    ORCH --> BOTS
    ORCH --> MODEL
    ORCH --> TOOLS
    SPEC --> FUSE
    BOTS --> FUSE
    MODEL --> FUSE
    TOOLS --> FUSE
    ORCH -.->|"fast path: direct / simple request<br/>skip specialist fan-out, not governance"| FUSE
    FUSE --> QA
    QA -->|"approved declarative plan only"| EXEC
    QA -->|"answer / read-only result"| OUT
    EXEC --> OUT
    OUT --> U

    IN -->|"context / request refs ↓"| LEDGER
    LEDGER -->|"ingress status / validation telemetry ↑"| IN
    ORCH -->|"dispatch trace / hop budget ↓"| LEDGER
    LEDGER -->|"latency / routing / dispatch telemetry ↑"| ORCH
    FUSE -->|"candidate & evidence provenance ↓"| LEDGER
    LEDGER -->|"synthesis status / conflict telemetry ↑"| FUSE
    QA -->|"policy decision / approval metadata ↓"| LEDGER
    LEDGER -->|"gate outcome / rejection telemetry ↑"| QA
    EXEC -->|"run metadata only; no raw secret payload ↓"| LEDGER
    LEDGER -->|"execution status / latency telemetry ↑"| EXEC

    QA -.->|"feedback loop #2: reject / revise<br/>bounded max_retries; re-check policy"| FUSE
    SPEC -.->|"feedback loop #1: evidence gap / conflict<br/>bounded re-dispatch via orchestrator"| ORCH
    BOTS -.->|"delegation result / conflict signal<br/>return to orchestrator; no free-running loop"| ORCH
    EXEC -.->|"execution failure / timeout / cancellation<br/>return status; retry only when policy permits"| ORCH

    classDef current fill:#e8f3ff,stroke:#3976b8,color:#153451,stroke-width:1.4px;
    classDef host fill:#fff4df,stroke:#b9822c,color:#533b12,stroke-width:1.4px;
    classDef governance fill:#f1eaff,stroke:#8060b4,color:#33204f,stroke-width:1.4px;
    classDef ledger fill:#e9f5ef,stroke:#43866a,color:#173d2c,stroke-width:1.4px;
    class U,IN,ORCH,CAT,SPEC,BOTS,MODEL,FUSE current;
    class PROF,TOOLS,EXEC host;
    class QA governance;
    class LEDGER ledger;
```

## 3. Ý nghĩa và quy ước mũi tên

| Kiểu kết nối | Ý nghĩa | Dùng khi |
|---|---|---|
| **Mũi tên thẳng xuống** `A --> B` | Propagation / dispatch | Request, context, plan hoặc artifact được chuyển sang stage kế tiếp |
| **Mũi tên thẳng lên** `B --> A` | Result / telemetry return | Kết quả, trạng thái, lỗi, latency hoặc provenance quay về tầng điều phối |
| **Mũi tên cong nét đứt** `B -.-> A` | Feedback / bounded re-dispatch | Có xung đột bằng chứng, thiếu dữ liệu, verifier từ chối hoặc stage thất bại |
| **Mũi tên hai chiều ngang** `A <--> B` | Collaboration / handoff | Hai năng lực trao đổi task context và kết quả theo contract |
| **Đường nối đến Ledger** | Context & audit exchange | Ghi/đọc tham chiếu, trạng thái và metadata có scope; không đồng nghĩa chia sẻ raw secrets |

**Không nên** nối mọi Agent với mọi Agent bằng các đường hai chiều. Mọi handoff phải do Orchestrator/UnifiedBotRuntime cho phép, có correlation ID, giới hạn depth/hops, timeout, concurrency và policy. Nhờ vậy, sơ đồ thể hiện sự hợp tác nhưng vẫn giữ được quyền kiểm soát trung tâm.

## 4. Vai trò từng tầng và mapping vào repository

| Tầng trong sơ đồ | Trách nhiệm | Implementation / nguồn trong repository | Trạng thái cần hiểu đúng |
|---|---|---|---|
| Ingress boundary | Kiểm tra request envelope và principal binding | `library/validation_and_safety/platform_request_validator/`, host authentication adapter | Validator không tự xác thực danh tính; gateway/auth service đa nền tảng chưa được xác minh |
| Platform profile | Cung cấp thông tin môi trường và ngân sách | Host/runtime adapter | Chưa có Platform Profiler độc lập được xác minh; không được xem là Candidate runtime hiện hành |
| Meta orchestration | Nạp catalog, định tuyến, quản lý context và dispatch | `library/agent_systems/generative_runtime/`, `agent-pipeline-orchestrator`, registry | Generative Runtime hiện có; không đồng nghĩa đã có distributed supervisor hoặc tự lập kế hoạch tùy ý |
| Catalog / registry | Tra cứu component, agent, bot, platform/proxy metadata | `CATALOG/index.json`, component registry, `agents/bots/registry.json` | Catalog là metadata; blueprint/reference không đồng nghĩa handler đã active |
| Specialist / knowledge | Tìm kiếm, xử lý domain và trả evidence | `library/knowledge_systems/`, Vietnamese literature specialists, specialist handlers | Các handler hiện có có phạm vi riêng; lexical search không phải vector DB |
| Bot collaboration | Chạy bot đã đăng ký và ủy thác có giới hạn | `library/agent_systems/unified_bot_runtime/` | 9 bot handlers được ghi nhận trong Generative Runtime docs; collaboration bị giới hạn depth/timeout/policy |
| Model / generation | Gọi model qua adapter được inject | `library/data_and_model_adapters/model_provider_router/`, GenerativeConversation, GenerativeAI | Router chọn adapter; endpoint/provider chỉ hoạt động khi host cấu hình và kết nối thành công |
| Context fusion | Hợp nhất output, chuẩn hóa response và tạo DAG khai báo | Generative Runtime, Master Council/planning, `response-normalizer` | Plan là mô tả tác vụ; không tự động đồng nghĩa được phép thực thi |
| Governance | Kiểm tra scope, invariant, approval và audit | `library/governance/scope_router/`, `safety_invariant_checker/`, `audit_logger/` | Có nền tảng local; đây không phải một policy service tập trung hoặc OS sandbox |
| Controlled execution | Chạy playbook đã review qua handler do host cấp | `library/agent_systems/host_agent/`, `task_playbook_planner/`, `workflow_graph_engine/` | HostAgent yêu cầu principal, handler, policy và authorization do host inject; write cần approval verifier |
| Context / audit | Lưu metadata run và provenance | `AuditLogger`, `ExperienceArchive`, memory/state components | AuditLogger là local append-only metadata journal; chưa có shared distributed context store |
| Output | Chuẩn hóa và trả response/result status | `library/output_processing/response_normalizer/` | Kết quả cần giữ source/provenance và trạng thái thực thi rõ ràng |

## 5. Luồng xử lý chuẩn

1. **Receive:** client gửi request envelope; host xác thực principal. Validator kiểm tra cấu trúc, kích thước và actor binding.
2. **Profile & route:** host có thể cung cấp runtime facts; Generative Runtime nạp catalog/registry và chọn capability phù hợp.
3. **Dispatch:** Orchestrator gửi task context tối thiểu đến specialist, bot, model adapter hoặc tool capability cần thiết.
4. **Collaborate:** specialist/bot có thể handoff hoặc ủy thác khi policy cho phép. Kết quả quay lại dưới dạng structured candidate, kèm status và provenance.
5. **Synthesize:** context fusion loại trùng, đối chiếu nguồn, giải quyết khác biệt và tạo response hoặc declarative DAG.
6. **Verify:** kiểm tra schema, evidence, scope, capability, safety và approval. Nếu bị từ chối, chỉ được revise/re-dispatch trong retry/hop/time budget.
7. **Execute (nếu được phép):** HostAgent kiểm tra principal, policy, authorization và handler trước khi WorkflowGraphEngine chạy DAG. Side effect không được đi vòng qua gate.
8. **Return & audit:** response normalizer tạo output; audit ghi metadata quyết định/run. Không ghi credentials hoặc raw sensitive payload vào audit mặc định.

### Fast path

Yêu cầu trực tiếp hoặc chỉ cần đọc có thể đi từ Orchestrator sang Context Fusion mà không fan-out sang nhiều agent. Fast path **không được bypass** request validation, output validation, policy hoặc governance; nếu phát sinh side effect thì vẫn phải qua execution gate.

### Feedback loops

- **Loop #1 — specialist/bot → orchestrator:** evidence conflict, thiếu context hoặc handler không phù hợp. Orchestrator có thể cross-check/re-dispatch một lần hoặc theo budget cấu hình; không để agent tự lặp.
- **Loop #2 — governance → synthesis:** verifier/policy từ chối candidate hoặc plan. Synthesis có thể sửa response/plan, nhưng candidate mới phải quay lại gate.
- **Execution feedback — executor → orchestrator:** timeout, cancellation hoặc handler failure được trả thành trạng thái. Retry chỉ áp dụng khi operation an toàn/idempotent và policy cho phép.

## 6. Candidate contract khuyến nghị

Các stage nên trả một envelope thống nhất thay vì chỉ trả text tự do:

```json
{
  "candidate_id": "candidate-<unique-id>",
  "run_id": "run-<correlation-id>",
  "stage_id": "specialist-or-tool-stage",
  "kind": "evidence | answer | plan | action_result",
  "status": "succeeded | partial | rejected | failed | skipped",
  "payload": {},
  "evidence": [
    {
      "source_id": "source-reference",
      "locator": "path-or-span",
      "confidence": null
    }
  ],
  "provenance": {
    "component_id": "registered-component-id",
    "component_version": "manifest-version",
    "provider_id": null
  },
  "budget": {
    "hop": 0,
    "latency_ms": null,
    "tokens": null
  },
  "policy": {
    "decision": "pending | allowed | denied | approval_required",
    "reason_code": null
  }
}
```

Đây là **contract đề xuất cho việc thống nhất**, không phải tuyên bố schema trên đã được triển khai. Giá trị confidence phải để `null` khi stage không có calibration/evidence đáng tin; không tự tạo điểm tin cậy.

## 7. Những điều không được suy diễn từ sơ đồ

- `CATALOG/index.json` có record không có nghĩa component, provider, proxy hoặc platform đang chạy.
- Bot blueprint không phải bot handler đã đăng ký.
- `ModelProviderRouter` không tự cấp credentials, tự khám phá endpoint hoặc tự tạo network transport.
- `WorkflowGraphEngine` thực thi DAG được cung cấp; `TaskPlaybookPlanner` chọn playbook đã duyệt, không phải planner tự do.
- `AuditLogger` có hash chain để phát hiện sửa đổi ngoài luồng thông thường; hash chain không phải chữ ký số hoặc bảo đảm chống kẻ tấn công có quyền ghi lại toàn bộ file.
- `SafetyInvariantChecker` là preflight metadata checker, không phải process sandbox, network firewall hay OS security boundary.
- Distributed context store, API Gateway đa nền tảng, shared session service, event delivery production và observability backend vẫn là hạng mục triển khai riêng.

## 8. Tài liệu liên quan

- [OpenMind Overview](OPENMIND_OVERVIEW.md)
- [Generative Runtime hợp nhất](OPENMIND_GENERATIVE_UNIFICATION.md)
- [Kiến trúc nền tảng AI hợp nhất](UNIFIED_AI_PLATFORM_ARCHITECTURE.md)
- [Governance](GOVERNANCE.md)
- [Agent systems](../library/agent_systems/README.md)
- [Catalog index](../CATALOG/index.json)


## 9. Master map — toàn bộ hệ sinh thái năng lực

Sơ đồ dưới đây là bản đồ **toàn repository theo miền chức năng**, không phải call graph của một request đơn lẻ. Các nhóm được nối theo vai trò logic; runtime chỉ nạp component đã đăng ký, enabled, tương thích và được host cho phép.

```mermaid
%%{init: {"flowchart": {"curve": "basis", "nodeSpacing": 28, "rankSpacing": 42}}}%%
flowchart TB
    CLIENT["CLIENTS<br/>Web · CLI · future iOS / Android · automation"]
    EDGE["INGRESS & CONTRACTS<br/>request schema · PlatformRequestValidator<br/>identity binding / gateway (gateway is future work)"]
    CORE["OPENMIND CORE RUNTIME<br/>Generative Runtime · AgentRegistry<br/>AgentPipelineOrchestrator · LocalAgentRuntime"]
    REG["CATALOG / COMPONENT REGISTRY<br/>component manifests · agent manifests<br/>bot registry · capability metadata"]

    subgraph CAP["CAPABILITY ECOSYSTEM — reusable library domains"]
      direction TB
      subgraph INPUT["1 · INPUT & UNDERSTANDING"]
        direction LR
        I1["TextPreprocessor"]
        I2["IntentClassifier"]
        I3["DocumentChunker"]
        I4["EntityExtractor"]
      end
      subgraph KNOW["2 · KNOWLEDGE & RETRIEVAL"]
        direction LR
        K1["LocalTextSearch<br/>lexical retrieval"]
        K2["VectorSimilarityIndex<br/>caller-supplied vectors"]
        K3["KnowledgeGraph"]
        K4["JSON registry / cache"]
      end
      subgraph MEM["3 · MEMORY & STATE"]
        direction LR
        M1["Conversation / Task Memory"]
        M2["UnifiedMemory<br/>scoped fact ledger"]
        M3["VersionedStateStore"]
        M4["ExperienceArchive<br/>run metadata"]
      end
      subgraph REASON["4 · REASONING & DECISION"]
        direction LR
        R1["ObjectiveEvaluator"]
        R2["StateAssessmentEngine"]
        R3["UtilityEngine"]
        R4["TaskPlaybookPlanner<br/>reviewed playbooks"]
      end
      subgraph AGENT["5 · AGENTS & WORKFLOW"]
        direction LR
        A1["Specialist Agents"]
        A2["UnifiedBotRuntime"]
        A3["HostAgent"]
        A4["WorkflowGraphEngine<br/>supplied DAG execution"]
      end
      subgraph MODEL["6 · MODELS & ADAPTERS"]
        direction LR
        D1["GenerativeConversation / GenerativeAI"]
        D2["ModelProviderRouter"]
        D3["OM-0<br/>native model research"]
        D4["ExternalAgentAdapter<br/>read-only boundary"]
      end
      subgraph QUALITY["7 · VALIDATION & OUTPUT"]
        direction LR
        V1["Evidence / Source Span"]
        V2["Dataset / Few-shot"]
        V3["Safety / Tone"]
        V4["ResponseNormalizer"]
      end
      subgraph GOV["8 · GOVERNANCE"]
        direction LR
        G1["ScopeRouter"]
        G2["SafetyInvariantChecker"]
        G3["AuditLogger"]
        G4["Approval verifier<br/>host-injected"]
      end
      subgraph EVOLVE["9 · EVALUATION & EVOLUTION"]
        direction LR
        E1["Benchmark contracts"]
        E2["EvolutionEngine"]
        E3["SkillForge<br/>non-executable proposals"]
      end
    end

    OUT["RESULT<br/>answer · evidence · task status · provenance"]
    ARCHIVE["RESEARCH / SOURCE ARCHIVE<br/>sources/ · experiments/ · docs/<br/>reference only; not auto-executable"]

    CLIENT --> EDGE --> CORE
    CORE <--> REG
    CORE --> INPUT
    INPUT --> KNOW
    KNOW <--> MEM
    CORE --> REASON
    REASON --> AGENT
    AGENT <--> MODEL
    KNOW --> QUALITY
    AGENT --> QUALITY
    MODEL --> QUALITY
    QUALITY --> GOV
    GOV -->|"permitted capability only"| AGENT
    QUALITY --> OUT
    AGENT -->|"run metadata"| MEM
    MEM -->|"scoped context"| CORE
    GOV -->|"policy / audit events"| MEM
    E1 --> E2 --> E3
    E2 -.->|"reviewed improvement proposals only"| REASON
    ARCHIVE -.->|"selective research → review → adaptation → tests → manifest"| CAP

    classDef runtime fill:#e8f3ff,stroke:#3976b8,color:#153451,stroke-width:1.4px;
    classDef capability fill:#edf7f2,stroke:#43866a,color:#173d2c,stroke-width:1.2px;
    classDef control fill:#f1eaff,stroke:#8060b4,color:#33204f,stroke-width:1.2px;
    classDef future fill:#fff4df,stroke:#b9822c,color:#533b12,stroke-width:1.2px;
    class CLIENT,EDGE,CORE,REG,OUT runtime;
    class I1,I2,I3,I4,K1,K2,K3,K4,M1,M2,M3,M4,R1,R2,R3,R4,A1,A2,A3,A4,D1,D2,D3,D4,V1,V2,V3,V4,E1,E2,E3 capability;
    class G1,G2,G3,G4 control;
    class ARCHIVE future;
```

### 9.1 Cách đọc bản đồ

- **Core Runtime** điều phối; không nên để mỗi capability tự tạo vòng điều phối riêng.
- **Input** biến request thành intent, entity và tài liệu có cấu trúc.
- **Knowledge** cung cấp dữ liệu/evidence; lexical search, vector ranking và graph là ba kỹ thuật khác nhau.
- **Memory** lưu context, facts, state và run metadata theo các scope khác nhau; không gộp mọi loại memory thành một kho không phân biệt.
- **Reasoning** đánh giá mục tiêu và chọn playbook; planner không phải executor.
- **Agents/Workflow** thực hiện handler và DAG được cấp; HostAgent giữ authorization boundary.
- **Models/Adapters** là năng lực suy luận/generation tùy cấu hình; router không tự tạo provider hoặc credentials.
- **Validation/Output** kiểm tra evidence, schema, chất lượng và chuẩn hóa kết quả.
- **Governance** kiểm soát scope, invariant, approval và audit ở trust boundary.
- **Evolution** đo benchmark và đề xuất cải tiến; không tự sửa code, publish skill hay deploy.

### 9.2 Nguồn tham khảo không phải runtime

`sources/` giữ upstream snapshots/submodules để nghiên cứu; `experiments/` giữ thử nghiệm; `docs/` giữ quyết định và hướng dẫn. Chúng chỉ đi vào active library sau quy trình: **chọn vấn đề → review nguồn/license → xác định capability thiếu → thiết kế contract → chuyển hóa tối thiểu → test/benchmark/security review → manifest/registry → enable có kiểm soát**.

## 10. Hướng phát triển — thứ tự ưu tiên

Lộ trình dưới đây ưu tiên một lát cắt chạy được đầu-cuối trước khi mở rộng autonomy hoặc distributed scale. Không triển khai tất cả nhóm agent cùng lúc.

| Giai đoạn | Ưu tiên | Việc cần làm | Điều kiện hoàn thành |
|---|---|---|---|
| **P0 — Foundation** | Rất cao | Đóng băng request/response/task/event/error/identity/capability contracts; rà soát manifest, versioning và duplicate | Schema + compatibility tests; principal được host xác thực; không tin actor từ client |
| **P1 — Local vertical slice** | Rất cao | Một ingress local → validator → intent/router → một reviewed playbook → HostAgent → WorkflowGraphEngine → retrieval/validator → response | Một luồng end-to-end có integration tests, trace/correlation ID, timeout/cancel và structured status |
| **P2 — Trust & governance** | Rất cao | Default-deny capability registry; read/write separation; approval verifier; redaction; audit; test untrusted tool/retrieval data | Write không thể chạy nếu thiếu approval; fail-closed khi thiếu policy/audit; scope isolation tests |
| **P3 — Knowledge & memory quality** | Cao | Ingestion lifecycle, source trust, citation/span grounding, deletion/retention, retrieval evaluation; chỉ thêm embeddings khi có model + pipeline | Bộ đánh giá retrieval/evidence; memory có scope/provenance; xóa và retention được test |
| **P4 — Provider & client adapter** | Cao | Một provider adapter thật sau ModelProviderRouter; bắt đầu Web hoặc CLI client mỏng; giữ credentials ở host | Adapter tests success/error/timeout/cancel; không lộ secret trong client; usage/cost metadata |
| **P5 — Operations & durability** | Trung bình-cao | Metrics, distributed tracing, alerting, health checks; sau đó mới durable queue/job leases/shared DB khi cần | Recovery/backup/restore, SLO, load test, rollback và vận hành được ghi nhận |
| **P6 — Multi-platform & advanced collaboration** | Sau MVP ổn định | iOS/Android adapters, authenticated event delivery, bounded multi-agent delegation, multimodal adapters | Cùng contract qua nhiều client; tenant isolation; hop/time/concurrency budgets; modality tests |
| **P7 — Controlled evolution** | Sau khi có đánh giá đáng tin | Benchmark baselines, evaluator, SkillForge review lifecycle, candidate promotion | Chỉ đề xuất; human review, regression/security tests và approval trước khi publish |

### Việc chưa nên làm sớm

1. Không triển khai 21 vai trò agent như 21 service độc lập.
2. Không xây vector database trước khi có embedding model, ingestion/deletion lifecycle và retrieval benchmark.
3. Không triển khai multi-provider failover trước khi có adapter, timeout, usage accounting và retry/idempotency policy.
4. Không cho agent shell, unrestricted network, arbitrary file write hoặc tự cài dependency.
5. Không xây distributed memory/session/queue nếu local vertical slice chưa chứng minh cần durability, tenancy hoặc concurrency.
6. Không gọi source archive, blueprint hoặc catalog record là runtime capability đang hoạt động.

## 11. Bản ghi nhớ định hướng OpenMind

> **OpenMind không phải tập hợp thật nhiều Agent. OpenMind là một hệ thống có cấu trúc, nơi mỗi năng lực có hợp đồng rõ ràng, có thể phối hợp, có thể kiểm chứng và chỉ được thực thi trong phạm vi được cấp phép.**

Ghi nhớ theo chuỗi:

**CONTRACTS → CORE RUNTIME → KNOWLEDGE & MEMORY → CONTROLLED EXECUTION → GOVERNANCE → EVALUATION → SCALE.**

Và theo 5 câu hỏi trước mỗi lần thêm component:

1. Năng lực này giải quyết vấn đề cụ thể nào?
2. Repository đã có component nào làm gần giống chưa?
3. Input/output contract và provenance là gì?
4. Ai được phép gọi; read hay write; cần approval nào?
5. Test/benchmark nào chứng minh nó tốt hơn mà không làm hỏng năng lực hiện có?

Nếu chưa trả lời được 5 câu hỏi này, chưa nên bật component trong active registry.

## 12. Tài liệu điều hướng

- [Architecture Overview](OPENMIND_OVERVIEW.md) — hiện trạng và ranh giới component.
- [Generative Runtime Unification](OPENMIND_GENERATIVE_UNIFICATION.md) — runtime tạo sinh, bot và tri thức.
- [Unified Multi-platform Architecture](UNIFIED_AI_PLATFORM_ARCHITECTURE.md) — kiến trúc triển khai đa nền tảng.
- [Implementation Roadmap](OPENMIND_IMPLEMENTATION_ROADMAP.md) — kế hoạch triển khai theo phase.
- [Platform Agent Roadmap](PLATFORM_AGENT_ROADMAP.md) — mapping 6 nhóm / 21 vai trò.
- [Learning Path](OPENMIND_LEARNING_PATH.md) — thứ tự đọc và học repository.
