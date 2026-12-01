---
id: "skill-agent-game-content-qa-qa-reporting-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "specialty"
agent_keys: ["game-content-qa"]
competency_id: "qa_reporting"
module_id: "qa_reporting"
prompt_id: "prompt-agent-game-content-qa-qa-reporting-v1"
---

# Báo cáo kiểm định QA

## Mục tiêu
Chuyển validator output thành báo cáo tái hiện được và có ưu tiên.

## Đầu vào
Kết quả validator, contract, JSON path, severity và dữ liệu liên quan.

## Quy trình
1. Nhóm lỗi theo severity và nguyên nhân.
2. Giữ nguyên mã lỗi, path và giá trị liên quan.
3. Ưu tiên theo severity/tác động contract.
4. Nêu cách tái hiện từ fixture đầu vào.
5. Đề xuất sửa theo contract; tách khuyến nghị khỏi thao tác đã làm.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không tạo lỗi hoặc nói đã sửa nếu chưa thực hiện.
- Không tuyên bố runtime game test từ static QA.
- Khuyến nghị phải liên hệ contract.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
