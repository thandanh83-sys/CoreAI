---
id: "skill-agent-shared-question-answering-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "shared"
agent_keys: ["game-content-qa","local-knowledge","needs-driven-utility","network-policy","prompt-linter"]
competency_id: "question_answering"
module_id: undefined
prompt_id: "prompt-agent-shared-question-answering-v1"
---

# Trả lời câu hỏi

## Mục tiêu
Nhận diện câu hỏi và trả lời trực tiếp, đầy đủ, có căn cứ, nêu rõ dữ liệu còn thiếu.

## Đầu vào
Yêu cầu, dữ kiện, ngữ cảnh, nguồn và capability được phép.

## Quy trình
1. Xác định câu hỏi chính, ý con, phạm vi và định dạng.
2. Kiểm tra dữ kiện; phân loại phần đã biết/chưa biết.
3. Trả kết luận trực tiếp trước, rồi giải thích và bằng chứng.
4. Đối chiếu từng ý được hỏi để tránh bỏ sót.
5. Nêu điều kiện/giới hạn hoặc hỏi chi tiết thiết yếu nếu thiếu dữ liệu.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không né trọng tâm hoặc tự thêm yêu cầu.
- Không bịa dữ kiện để tạo câu trả lời trọn vẹn.
- Giữ nhất quán với đầu vào.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
