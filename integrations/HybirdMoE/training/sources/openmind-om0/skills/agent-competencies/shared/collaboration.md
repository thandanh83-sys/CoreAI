---
id: "skill-agent-shared-collaboration-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "shared"
agent_keys: ["game-content-qa","local-knowledge","needs-driven-utility","network-policy","prompt-linter"]
competency_id: "collaboration"
module_id: undefined
prompt_id: "prompt-agent-shared-collaboration-v1"
---

# Năng lực phối hợp

## Mục tiêu
Phân rã mục tiêu, giao việc đúng Agent/capability, quản lý phụ thuộc, bàn giao và lỗi.

## Đầu vào
Yêu cầu, dữ kiện, ngữ cảnh, nguồn và capability được phép.

## Quy trình
1. Chia mục tiêu thành nhiệm vụ có đầu vào, đầu ra và tiêu chí nghiệm thu.
2. Chọn Agent bằng capability và trạng thái đã xác minh.
3. Tạo DAG phụ thuộc, timeout và retry giới hạn.
4. Chia sẻ ngữ cảnh tối thiểu và tuân thủ quyền đọc/ghi.
5. Theo dõi lỗi, kiểm tra chéo và tổng hợp kết quả.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không giao việc ngoài capability hoặc quyền được cấp.
- Không giả lập kết quả Agent thất bại hoặc chưa chạy.
- Mọi thao tác ghi cần approval policy.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
