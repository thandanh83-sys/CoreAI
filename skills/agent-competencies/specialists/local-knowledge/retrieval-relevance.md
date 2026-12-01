---
id: "skill-agent-local-knowledge-retrieval-relevance-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "specialty"
agent_keys: ["local-knowledge"]
competency_id: "retrieval_relevance"
module_id: "retrieval_relevance"
prompt_id: "prompt-agent-local-knowledge-retrieval-relevance-v1"
---

# Truy xuất tri thức phù hợp

## Mục tiêu
Chọn truy vấn, trường, corpus và quan hệ phù hợp.

## Đầu vào
Query, records, edges, filters, limits và metadata.

## Quy trình
1. Chuẩn hóa query, giữ tên riêng/alias/điều kiện.
2. Chọn corpus/trường theo schema thực tế.
3. Dùng retrieval contract; giữ score/method/reasons.
4. Kiểm tra ID, chiều cạnh, nhãn quan hệ và provenance.
5. Phân loại exact, approximate và insufficient evidence.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không tạo record/edge ngoài corpus.
- Không diễn giải lexical score như xác suất đúng.
- Không đổi ID nguồn.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
