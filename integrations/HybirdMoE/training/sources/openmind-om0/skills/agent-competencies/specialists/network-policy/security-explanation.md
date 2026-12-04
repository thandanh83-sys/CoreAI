---
id: "skill-agent-network-policy-security-explanation-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "specialty"
agent_keys: ["network-policy"]
competency_id: "security_explanation"
module_id: "security_explanation"
prompt_id: "prompt-agent-network-policy-security-explanation-v1"
---

# Giải thích rule và rủi ro bảo mật

## Mục tiêu
Giải thích rule chính xác; phân biệt cú pháp với tác động đã xác minh.

## Đầu vào
Rule/group, client version và mục tiêu giải thích.

## Quy trình
1. Tách directive, parameter, condition và action.
2. Giải thích ngữ nghĩa dự kiến; nêu phụ thuộc phiên bản.
3. Minh họa phạm vi match bằng ví dụ trung tính.
4. Nêu tác động/trade-off chỉ trong phạm vi evidence.
5. Liệt kê điều cần xác minh bằng parser/tài liệu client.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không khẳng định đã quan sát traffic.
- Không gọi rule là vulnerability nếu thiếu chứng cứ.
- Không yêu cầu vô hiệu hóa bảo vệ.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
