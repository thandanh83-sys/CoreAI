<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Work Item Dispatch Planner

<p align="center"><em>Chọn việc nào đủ điều kiện được dispatch — không tự khởi chạy công việc.</em></p>

Planner xác định cho tracker/queue. Nó chọn item có trạng thái dispatch hợp lệ, kiểm tra blocker, label, claim hiện hữu, thời điểm retry và giới hạn concurrency tổng/theo trạng thái. Thứ tự dựa trên priority số, thời gian tạo và identifier.

## Ranh giới

Planner không poll GitHub/Linear/Jira, không tạo workspace, không launch agent, không lưu scheduler state và không mutate tracker. Host supervisor cung cấp item đã chuẩn hóa và claim.

Dùng planner để quyết định *việc nào có thể được dispatch*. TaskPlaybookPlanner chọn kế hoạch đã duyệt; WorkflowGraphEngine thực thi dependency graph.

Implementation được tham khảo kiến trúc từ Symphony nhưng **không phải bản port của dịch vụ Elixir Symphony**.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
