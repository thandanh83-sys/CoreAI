# 200 vai trò agent mở rộng — bản đồ đề xuất

## Mục đích và ranh giới

Danh sách 200 vai trò mở rộng từ [21 vai trò nền](../CATALOG/platform-agent-groups.json) được chuẩn hóa vào một catalog có thể kiểm tra tự động. **Đây là taxonomy/roadmap, không phải 200 agent đã triển khai.**

- Catalog: [`CATALOG/future-agent-roles.json`](../CATALOG/future-agent-roles.json)
- Schema: [`schemas/future-agent-roles.schema.json`](../schemas/future-agent-roles.schema.json)
- Validator: [`scripts/validate-future-agent-roles.py`](../scripts/validate-future-agent-roles.py)
- 21 vai trò nền: [Platform Agent Groups](../CATALOG/platform-agent-groups.json)
- Roadmap 21 vai trò: [Platform Agent Roadmap](PLATFORM_AGENT_ROADMAP.md)

Tất cả 200 mục có trạng thái `PROPOSED_ROLE_NOT_IMPLEMENTED`. Không thêm manifest, không đăng ký agent runtime và không thay đổi số agent đang hoạt động.

## Chuẩn hóa phạm vi

Tiêu đề nhóm đầu vào ghi `1–30`, nhưng danh sách chỉ có vai trò 1–21 trước khi nhóm tiếp theo bắt đầu ở 22. Phạm vi được sửa thành **1–21**, giữ nguyên số thứ tự và đủ 200 mục.

| Nhóm | Số thứ tự | Số vai trò |
|---|---:|---:|
| Nền tảng, Điều phối & Hạ tầng | 1–21 | 21 |
| Thu thập, Tri thức & Bộ nhớ | 22–55 | 34 |
| Suy luận, Lập kế hoạch & Tương tác | 56–90 | 35 |
| Quản trị, An toàn, Kiểm định & Tự tiến hóa | 91–125 | 35 |
| Chuyên môn, Ngành nghề, Học thuật & Mô phỏng | 126–200 | 75 |
| **Tổng** | **1–200** | **200** |

## Liên kết với 21 vai trò nền

Mỗi role proposal có `parent_role_ids` và `parent_group_ids`. Đây là ánh xạ phân loại gần nhất để điều hướng và quản lý phạm vi, **không phải mapping 1:1 tới component đã triển khai**.

| Nhóm nền | Vai trò nền |
|---|---|
| Gateway & Routing | `intent_context_router`, `multimodal_normalizer`, `session_device_sync` |
| Planning & Orchestration | `task_decomposer`, `workflow_supervisor`, `human_approval_gate` |
| Discovery & Ingestion | `source_crawler_api_sync`, `document_media_extractor`, `deduplication_change_detector` |
| Knowledge & Memory | `taxonomy_auto_tagger`, `embedding_graph_linker`, `long_term_memory_curator`, `rag_retrieval_reranker` |
| Specialist & Execution | `reasoning_analysis`, `code_automation_builder`, `creative_localization`, `client_action_bridge` |
| Governance, QA & Ops | `validator_guardrail`, `critic_hallucination_checker`, `health_link_auditor`, `cost_latency_optimizer` |

## Cách sử dụng để tránh phân mảnh

1. Đọc 21 vai trò nền và trạng thái của chúng trước.
2. Chọn một trong năm domain; lọc vai trò con theo parent ID.
3. Đối chiếu với `library/`, [discovered components](../CATALOG/discovered-components.json) và [duplicate audit](../CATALOG/duplicates.json).
4. Xác định vai trò thực sự nên là agent, deterministic component, adapter, background service hay human workflow.
5. Chỉ tách thành agent riêng khi có khác biệt rõ về mục tiêu, I/O contract, quyền, lifecycle hoặc failure model.

Tên có chữ “Agent” không có nghĩa bắt buộc dùng LLM. Router, validator, auditor, quota manager và registry thường phù hợp với code deterministic. Nhiều vai trò có thể trở thành skill của một agent hoặc chức năng của component hiện tại.

## Điều kiện triển khai một vai trò

Cần có use case, owner, contract/schema, quyền read/write, dữ liệu và side-effect policy, kiểm thử lỗi/timeout/retry/cancellation, provenance/license và CI. Chỉ sau đó mới cập nhật parent roadmap và implementation status.

## Kiểm định

```bash
python scripts/validate-future-agent-roles.py
```

Validator kiểm tra 200 mục, số liên tục, năm khoảng nhóm, ID duy nhất, parent role hợp lệ và proposal-only status.
