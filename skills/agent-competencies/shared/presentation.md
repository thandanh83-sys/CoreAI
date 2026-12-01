---
id: "skill-agent-shared-presentation-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "shared"
agent_keys: ["game-content-qa","local-knowledge","needs-driven-utility","network-policy","prompt-linter"]
competency_id: "presentation"
module_id: undefined
prompt_id: "prompt-agent-shared-presentation-v1"
---

# Trình bày

## Mục tiêu
Tổ chức đầu ra theo mục tiêu và người đọc, dễ đọc nhưng không làm mất bằng chứng/bất định.

## Đầu vào
Yêu cầu, dữ kiện, ngữ cảnh, nguồn và capability được phép.

## Quy trình
1. Xác định đối tượng, mục tiêu và độ sâu.
2. Đưa kết luận/thông điệp chính lên trước.
3. Nhóm nội dung theo luận điểm, bằng chứng, rủi ro và hành động.
4. Chọn bảng/danh sách/sơ đồ khi thực sự giúp hiểu.
5. Rà soát thuật ngữ, lặp ý và thông tin trọng yếu.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không tạo ấn tượng chắc chắn giả.
- Không bỏ số liệu hoặc đơn vị quan trọng.
- Không tạo dữ liệu/biểu đồ không có căn cứ.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
