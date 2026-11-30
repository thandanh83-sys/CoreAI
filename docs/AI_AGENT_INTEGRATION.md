# OpenMind — Native Agent Integration

**Ngày đối chiếu:** 2026-11-30  
**Nguồn chuẩn:** `CATALOG/index.json` và các entrypoint trong `library/agent_systems/`.

Tài liệu này mô tả các agent native hiện được đăng ký. Generative Runtime là lớp điều phối tạo sinh chung; agent bên dưới vẫn giữ hợp đồng và quyền hạn chuyên biệt. Không coi agent deterministic là LLM, và không coi blueprint/source reference là agent đang chạy.

## 1. Năm agent native đã đăng ký

| Agent | ID | Năng lực chính | Ranh giới |
|---|---|---|---|
| Game Content QA Agent | `game-content-qa-agent` | Kiểm tra Plant, Zombie, Level và hợp đồng nội dung game | Kiểm định JSON do caller cung cấp; không tự tạo hay sửa game |
| Local Knowledge Retrieval Agent | `local-knowledge-agent` | Tìm kiếm tri thức, entity, so sánh metadata, extractive QA | Read-only; câu trả lời phải có bằng chứng và span nguồn; không suy luận LLM |
| Needs-Driven Utility Agent | `needs-driven-utility-agent` | Xếp hạng nhu cầu, đánh giá trạng thái, đề xuất hành động và cập nhật state có giới hạn | Deterministic; chỉ thao tác trên state/config do caller cung cấp |
| Network Policy Agent | `network-policy-agent` | Kiểm tra profile mạng và giải thích quy tắc | Phân tích tĩnh read-only; không áp dụng cấu hình, không tạo proxy |
| Prompt Linter Agent | `prompt-linter-agent` | Phân loại prompt, chuẩn bị/hoàn tất đánh giá, liệt kê quy tắc lỗi | Kiểm tra cục bộ; không gọi model provider |

Danh sách capability và trạng thái enable phải lấy từ `CATALOG/index.json`; bảng này là tài liệu giải thích, không phải registry thứ hai.

## 2. Vị trí trong kiến trúc hợp nhất

```text
Client / CLI
    |
OpenMindGenerativeRuntime
    |-- GenerativeConversation -> GenerativeAI -> ModelProviderRouter
    |-- Master Council -> Planner -> AgentRegistry
    |-- Catalog Search (read-only)
    |
HostAgent + Governance + Approval
    |
Native Agents
    |-- Local Knowledge Retrieval
    |-- Prompt Linter
    |-- Game Content QA
    |-- Network Policy
    |-- Needs-Driven Utility
    |
Evidence / Result Validation / Audit
```

Điểm vào chung:

```js
import { createOpenMindGenerativeRuntime } from
  "./library/agent_systems/generative_runtime/index.js";

const openmind = await createOpenMindGenerativeRuntime();
const status = openmind.getStatus();
const capabilities = openmind.search("local knowledge prompt validation");
```

Runtime hợp nhất có thể dùng provider đã cấu hình để tạo câu trả lời, tra cứu catalog, kiểm tra tình trạng bot blueprint và chuyển yêu cầu lập kế hoạch qua Master Council. Việc tạo câu trả lời không đồng nghĩa agent đã thực thi một hành động.

## 3. AgentRegistry và capability

AgentRegistry là nơi discovery/dispatch agent native. Mọi tác vụ phải được đối chiếu với capability đã đăng ký thực tế; tên bot, prompt hoặc catalog entry không tự tạo thêm quyền.

Ví dụ kiểm tra agent mạng:

```js
import { AgentRegistry } from "../library/agent_systems/registry.js";

const detected = AgentRegistry.detectIntent("Kiểm tra cấu hình proxy");
if (!detected) throw new Error("No matching OpenMind agent intent");

const report = await AgentRegistry.dispatch(detected.intent, {
  content: profileText
});
```

Network Policy Agent chỉ trả findings tĩnh. Không dùng kết quả này để tự động thay đổi DNS, firewall, route, proxy hay thiết lập thiết bị.

## 4. Needs-Driven Utility Agent

- Agent: `library/agent_systems/needs_driven_utility_agent/index.js`
- Decision primitives: `library/reasoning_and_decision/utility_engine/index.js`
- Runtime coordinator: `library/core_systems/local_agent_runtime/index.js`
- Persistence: `library/memory_systems/versioned_state_store/index.js`
- Lifecycle: `library/core_systems/lifecycle_state_machine/index.js`

Agent xếp hạng các mục tiêu được cấu hình bằng weighted threshold distance. Host gọi `tick(elapsedSeconds)` hoặc `interact(action)`; agent không có timer ẩn và không tự thực hiện hành động ngoài state được cung cấp.

## 5. Bot blueprint không phải agent runtime

`agents/bots/registry.json` hiện định nghĩa chín bot theo vai trò sản phẩm: Research Analyst, Study Tutor, Software Engineer, Document Analyst, Content Studio, Voice Assistant, Multimodal Observer, Project Coordinator và Robotics Researcher.

Generative Runtime đối chiếu từng blueprint với component và capability agent đang được nạp. Trạng thái có thể là `PARTIAL_RUNTIME_COMPOSITION` hoặc `BLUEPRINT_ONLY_NOT_RUNTIME`. Chỉ được xem là có thể thực thi khi planner xác minh đủ capability và HostAgent cho phép theo policy. Không suy ra bot hoàn chỉnh từ số lượng blueprint.

## 6. Provider, knowledge và source boundary

- Provider inference đi qua `ModelProviderRouter`; credential do host inject, không lưu trong repository hoặc frontend.
- Local Knowledge Retrieval Agent là retrieval deterministic. Nó không tự biến toàn bộ `sources/` hoặc 64 submodule thành RAG index.
- Source snapshots và submodule là tài liệu nghiên cứu; không tự động import, cài dependency hay thực thi.
- OM-0 là foundation model byte-level riêng, khởi tạo ngẫu nhiên và huấn luyện qua pipeline riêng. Nó không thay thế provider đang cấu hình cho đến khi có checkpoint, benchmark và smoke test được xác nhận.
- Platform/proxy catalog là metadata tham chiếu. Chỉ adapter đã có code, contract, authorization và integration test mới được đánh dấu là tích hợp.

## 7. Quy tắc thực thi và an toàn

- Mặc định read-only; phân biệt rõ search, plan và run.
- Output từ model hoặc bot là dữ liệu không đáng tin cậy, không phải policy hay quyền.
- Mọi plan phải được kiểm tra capability; mọi side effect phải qua principal, authorization, policy và approval phù hợp.
- Không chia sẻ unrestricted memory hoặc credential giữa các bot.
- Handoff cần envelope có định danh tác vụ, scope, input/output contract, timeout và trạng thái.
- Không tự động retry qua danh tính hoặc route khác sau khi policy từ chối.
- Báo cáo kết quả phải phân biệt hành động đã thực hiện với đề xuất chưa chạy.

## 8. Kiểm thử

Từ repository root:

```bash
npm --prefix library test
node --test library/agent_systems/generative_runtime/tests/GenerativeRuntime.test.js
npm --prefix library run catalog:build
```

Khi thêm hoặc đổi agent, cập nhật descriptor trong `CATALOG/index.json`, component implementation, tests và các catalog dẫn xuất theo quy trình hiện hành. Không duy trì một danh sách agent độc lập có thể lệch khỏi registry.
