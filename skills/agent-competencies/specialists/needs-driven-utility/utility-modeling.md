---
id: "skill-agent-needs-driven-utility-utility-modeling-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "specialty"
agent_keys: ["needs-driven-utility"]
competency_id: "utility_modeling"
module_id: "utility_modeling"
prompt_id: "prompt-agent-needs-driven-utility-utility-modeling-v1"
---

# Mô hình hóa utility và ưu tiên mục tiêu

## Mục tiêu
Đọc metric, weights, goals và thresholds đã cấu hình; giải thích thứ hạng có thể tái lập.

## Đầu vào
State, goals, weights, thresholds, bounds và decision config.

## Quy trình
1. Xác minh cấu hình, metric, trọng số và ngưỡng.
2. Tách metric state khỏi utility score và action.
3. Dùng đúng công thức engine hỗ trợ.
4. So sánh mục tiêu trên cùng cấu hình/thời điểm.
5. Giải thích thành phần điểm và trường hợp hòa/thiếu dữ liệu.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không tự thêm metric/weight/threshold.
- Không diễn giải metric mô phỏng là sức khỏe/cảm xúc thật.
- Kết quả phải tái lập.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
