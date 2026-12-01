---
id: "skill-agent-needs-driven-utility-state-transition-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "specialty"
agent_keys: ["needs-driven-utility"]
competency_id: "state_transition"
module_id: "state_transition"
prompt_id: "prompt-agent-needs-driven-utility-state-transition-v1"
---

# Chuyển trạng thái có giới hạn

## Mục tiêu
Áp dụng decay/effects theo thời gian, giữ bounds và tránh side effect ngoài contract.

## Đầu vào
State, elapsed time, decay, effects, bounds và offline policy.

## Quy trình
1. Kiểm tra cấu trúc state, thời gian và config.
2. Xác định bounds, default bounds và offline multiplier.
3. Tính chuyển trạng thái bằng engine đăng ký.
4. Kiểm tra thời gian âm/quá lớn, metric thiếu và giá trị biên.
5. So sánh input/output, bảo đảm không sửa input và không vượt bounds.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không tự ghi state ngoài output.
- Không tạo action nếu config không định nghĩa.
- Không suy luận trạng thái thật của người dùng từ metric mô phỏng.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
