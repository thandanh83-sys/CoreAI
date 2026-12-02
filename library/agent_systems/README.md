<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Tác tử và điều phối

<p align="center"><em>Agent là năng lực có giới hạn và hợp đồng — không phải quyền tự chủ vô hạn.</em></p>

## Thành phần hiện có

- `generative-runtime` — điểm vào tạo sinh chung; kết nối provider, Master Council, agent registry, task-bot profiles và CapabilityRuntime theo chế độ có kiểm soát.
- `CapabilityRuntime` — chạy 11 năng lực native theo DAG, truyền kết quả có khai báo, giới hạn thời gian và báo lỗi từng nhánh; không tự cấp quyền side effect.
- `agent-pipeline-orchestrator` — điều phối các stage chuyên biệt do caller định nghĩa.
- `game-content-qa-agent` — kiểm tra nội dung game theo contract.
- `host-agent` — kết hợp playbook đã review, handler được cấp quyền và DAG có giới hạn.
- `local-knowledge-agent` — tìm kiếm cục bộ, duyệt graph và so metadata.
- `needs-driven-utility-agent` — xếp hạng mục tiêu đã cấu hình và cập nhật state số trong giới hạn.
- `network-policy-agent` — kiểm tra tĩnh văn bản network policy được cung cấp.
- `task-playbook-planner` — chọn playbook đã review và xác thực dependency graph.
- `work-item-dispatch-planner` — chọn work item đủ điều kiện theo ràng buộc queue.
- `workflow-graph-engine` — thực thi DAG được cung cấp với concurrency và cancellation có giới hạn.

## Chuẩn tối thiểu

Mỗi agent phải khai báo identity/capability trong manifest, có test cho boundary conditions và chỉ được bật sau review. Không chạy code trong `sources/`; không gọi deterministic wrapper là model agent.

*Agent có trách nhiệm phải biết phạm vi của mình — và dừng đúng lúc.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>


### Kết nối tạo sinh

Dùng createOpenMindGenerativeRuntime() từ generative_runtime/index.js để gọi reply, search, plan hoặc run. Bot profiles vẫn được kiểm tra theo capability đang nạp; plan và run vẫn chịu governance/approval. Xem [hướng dẫn hợp nhất](../../../docs/OPENMIND_GENERATIVE_UNIFICATION.md).


### Khai báo toàn hệ thống

Toàn bộ định danh và quan hệ được tập hợp trong [Universal System Manifest](../../../CATALOG/system-manifest.json). Đồ thị runtime được dựng từ registry chuẩn và quan sát trạng thái thật; các Bot blueprint, Skill/Prompt đang chờ review, source submodule và adapter chưa triển khai luôn giữ trạng thái riêng, không bị coi là worker đang chạy.
