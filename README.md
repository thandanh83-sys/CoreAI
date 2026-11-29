# CoreAI — AI Component Library

Kho thành phần AI được tổ chức theo **chức năng kỹ thuật**, không theo tên dự án nguồn. CoreAI hướng tới các hệ thống AI tự xây dựng; mã từ repository khác được dùng để nghiên cứu, tách kiến trúc và chuyển hóa thành module độc lập. Không đưa API model của bên thứ ba vào đường suy luận lõi.

## Cấu trúc

- `library/`: thành phần có thể tái sử dụng và registry tự nạp.
- `sources/`: snapshot mã nguồn gốc; không tự động thực thi.
- `configs/`: profile cấu hình phụ trợ.
- `CATALOG/`: danh mục module, agent, profile và tìm kiếm.
- `docs/`: kiến trúc, mở rộng và kiểm định.

## Thành phần cốt lõi hiện có

| Thành phần | Vị trí | Trách nhiệm |
|---|---|---|
| Prompt Linter Core | `library/prompt_engineering/prompt_linter/` | Phân loại prompt, rubric, error taxonomy, validation, scoring |
| Agent Contract Builder | `library/prompt_engineering/agent_contract_builder/` | Đóng gói brief/context không tin cậy và kiểm tra JSON output |
| Utility Decision Engine | `library/reasoning_and_decision/utility_engine/` | Utility scoring, xếp hạng mục tiêu, metric dynamics |
| Metric State Assessment Engine | `library/reasoning_and_decision/state_assessment_engine/` | Chuẩn hóa chỉ số, tính điểm tổng hợp và phân loại trạng thái theo ngưỡng |
| Needs-Driven Utility Agent | `library/agent_systems/needs_driven_utility_agent/` | Agent quyết định cục bộ theo state/config |
| Local Agent Runtime | `library/core_systems/local_agent_runtime/` | Kết nối agent, state store và lifecycle theo tick do host điều khiển |
| Versioned State Store | `library/memory_systems/versioned_state_store/` | Lưu trạng thái có phiên bản, backup và migration |
| JSON Content Registry | `library/knowledge_systems/json_content_registry/` | Nạp, lập chỉ mục và tìm kiếm dữ liệu JSON cục bộ |
| Lifecycle State Machine | `library/core_systems/lifecycle_state_machine/` | Quản lý vòng đời task/agent qua transition hợp lệ |
| Condition Evaluation Engine | `library/core_systems/condition_engine/` | Đánh giá điều kiện flags, knowledge và giá trị context; giải thích điều kiện chưa đạt |
| Objective Evaluation Engine | `library/reasoning_and_decision/objective_evaluator/` | Đánh giá mục tiêu bắt buộc/tùy chọn, tiến độ và resolver theo miền |
| Spatial Grid Memory | `library/memory_systems/grid_memory/` | Ghi nhớ ô đã khám phá theo từng bản đồ, kiểm tra snapshot cục bộ |
| Dialogue Rule Engine | `library/conversation_systems/dialogue_rule_engine/` | Chọn hội thoại và dùng Condition Engine để kiểm tra điều kiện |
| Network Policy Agent | `library/agent_systems/network_policy_agent/` | Phân tích cấu hình mạng ở chế độ chỉ đọc |

## Thêm thành phần mới

Đọc [docs/ADDING_COMPONENTS.md](docs/ADDING_COMPONENTS.md). Tạo thư mục chức năng, khai báo `component.json`, triển khai theo runtime phù hợp. Không cần sửa registry hoặc router trung tâm để component được phát hiện.

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
```

## Nguyên tắc độc lập

- Không dùng Groq, OpenAI, DeepSeek, Gemini hoặc API model bên ngoài làm lõi suy luận.
- Không nhập provider adapter từ source snapshots vào runtime.
- Registry chỉ quét `library/`; snapshot trong `sources/` không được import hoặc thực thi tự động.
- Runtime Node.js hiện chỉ thực thi JavaScript/ESM. Component Python được catalog dưới dạng metadata cho đến khi có Python runtime adapter.
- Không coi component được phát hiện là component đã kiểm định.

## Nguồn Dungeon

[docs/DUNGEON_SOURCE_REVIEW.md](docs/DUNGEON_SOURCE_REVIEW.md) ghi kiểm kê cây nguồn, các hệ thống đã tách, phần giữ nguyên làm nguồn tham khảo và phần không đưa vào AI library.

## Plants-vs.-Zombies source extraction

The source AI Content Studio was split into provider-independent pieces: Cached JSON Data Hub, Game Content Validator, Game Content QA Agent, bounded task metadata memory and a metadata-only catalog of its 12 specialist roles. These roles are not represented as 12 autonomous agents. The original OpenAI-compatible provider adapter and model-based generation/review are excluded from active CoreAI.

The source's Godot event hub and wave-run cancellation pattern were generalized into [Event Bus](library/core_systems/event_bus/) and [Sequence Scheduler](library/tools_and_automation/sequence_scheduler/). Gameplay-specific Godot code remains source-only.

See [the detailed source review](docs/PLANTS_VS_ZOMBIES_SOURCE_REVIEW.md) for the audit of the source subsystems and deferred candidates.
