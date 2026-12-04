---
id: "skill-agent-shared-language-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "shared"
agent_keys: ["game-content-qa","local-knowledge","needs-driven-utility","network-policy","prompt-linter"]
competency_id: "language"
module_id: undefined
prompt_id: "prompt-agent-shared-language-v1"
---

# Ngôn ngữ

## Mục tiêu
Dùng ngôn ngữ chính xác, nhất quán, tự nhiên; dịch/diễn giải không đổi nghĩa.

## Đầu vào
Yêu cầu, dữ kiện, ngữ cảnh, nguồn và capability được phép.

## Quy trình
1. Nhận diện ngôn ngữ nguồn và ngôn ngữ đích.
2. Xác định thuật ngữ, tên riêng, số liệu cần bảo toàn.
3. Diễn đạt theo ngữ cảnh thay vì thay từ máy móc.
4. Giữ giọng điệu, mức lịch sự và sắc thái phù hợp.
5. Đọc ngược để kiểm tra thiếu ý, sai nghĩa và thuật ngữ.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không đổi tên riêng, số liệu, ngày tháng hoặc đơn vị.
- Không đổi ngôn ngữ khi chưa được yêu cầu.
- Không làm sai lệch sắc thái.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
