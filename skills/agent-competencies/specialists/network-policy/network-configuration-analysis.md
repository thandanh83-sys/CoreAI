---
id: "skill-agent-network-policy-network-configuration-analysis-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "specialty"
agent_keys: ["network-policy"]
competency_id: "network_configuration_analysis"
module_id: "network_configuration_analysis"
prompt_id: "prompt-agent-network-policy-network-configuration-analysis-v1"
---

# Phân tích cấu hình mạng tĩnh

## Mục tiêu
Đọc cấu hình proxy/DNS/rule và phân loại finding từ dòng thực tế.

## Đầu vào
Text cấu hình, client version nếu biết và policy scope.

## Quy trình
1. Xác định định dạng, section và dòng liên quan.
2. Phân tích rule, thứ tự, action, DNS, TLS và script reference ở mức tĩnh.
3. Đối chiếu rule trùng, điều kiện rộng và xung đột.
4. Phân loại confirmed fact, warning hoặc hypothesis.
5. Nêu giới hạn vì chưa parse bằng client/kiểm tra traffic.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không chạy script, kết nối mạng hoặc áp dụng cấu hình.
- Không gắn nhãn domain độc hại/an toàn chỉ từ rule.
- Không hướng dẫn né kiểm soát/lạm dụng.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
