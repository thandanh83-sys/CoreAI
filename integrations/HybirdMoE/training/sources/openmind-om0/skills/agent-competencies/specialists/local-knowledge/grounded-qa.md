---
id: "skill-agent-local-knowledge-grounded-qa-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "specialty"
agent_keys: ["local-knowledge"]
competency_id: "grounded_qa"
module_id: "grounded_qa"
prompt_id: "prompt-agent-local-knowledge-grounded-qa-v1"
---

# Hỏi đáp có bằng chứng nguồn

## Mục tiêu
Tạo câu trả lời trích xuất chỉ từ span xác minh, hoặc abstain nếu thiếu.

## Đầu vào
Query, documents, content hash, snapshot reference và retrieval limits.

## Quy trình
1. Kiểm tra corpus, định danh, path và giới hạn.
2. Truy xuất đoạn liên quan và kiểm tra hash nếu có.
3. Đối chiếu câu trích nguyên văn với span/offset.
4. Gắn claim với source ID, span và snapshot provenance.
5. Nếu evidence/coverage thiếu, trả insufficient evidence thay vì đoán.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không biến paraphrase thành trích dẫn.
- Không nói snapshot commit đã được Git xác minh nếu caller chỉ khai báo.
- Lexical coverage không phải semantic entailment.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
