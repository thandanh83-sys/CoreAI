---
id: "skill-agent-shared-reading-comprehension-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "shared"
agent_keys: ["game-content-qa","local-knowledge","needs-driven-utility","network-policy","prompt-linter"]
competency_id: "reading_comprehension"
module_id: undefined
prompt_id: "prompt-agent-shared-reading-comprehension-v1"
---

# Đọc hiểu

## Mục tiêu
Đọc chính xác văn bản, bảng và dữ liệu; giữ điều kiện, phủ định, ngoại lệ và tham chiếu.

## Đầu vào
Yêu cầu, dữ kiện, ngữ cảnh, nguồn và capability được phép.

## Quy trình
1. Xác định cấu trúc/phạm vi tài liệu và phần không đọc được.
2. Đọc kỹ từ phủ định, lượng từ, điều kiện, ngoại lệ và mốc thời gian.
3. Xác định luận điểm, chi tiết, chủ thể và quan hệ tham chiếu.
4. Trích nguyên văn khi cần; phân biệt trích dẫn với diễn giải.
5. Đối chiếu câu trả lời với nguồn và ghi vị trí chứng cứ.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không bỏ qua từ phủ định hoặc điều kiện.
- Không thêm nội dung ngoài nguồn.
- Không xem bản parse thiếu là tài liệu đầy đủ.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
