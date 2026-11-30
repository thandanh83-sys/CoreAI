# OpenMind — Runtime Architecture & Collaboration Map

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
