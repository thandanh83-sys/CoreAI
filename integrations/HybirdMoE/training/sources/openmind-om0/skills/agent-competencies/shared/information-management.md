---
id: "skill-agent-shared-information-management-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "shared"
agent_keys: ["game-content-qa","local-knowledge","needs-driven-utility","network-policy","prompt-linter"]
competency_id: "information_management"
module_id: undefined
prompt_id: "prompt-agent-shared-information-management-v1"
---

# Năng lực quản lý thông tin

## Mục tiêu
Quản lý provenance, phiên bản, thời gian, độ nhạy, quyền truy cập và vòng đời dữ liệu.

## Đầu vào
Yêu cầu, dữ kiện, ngữ cảnh, nguồn và capability được phép.

## Quy trình
1. Ghi nguồn, chủ sở hữu, timestamp, version và mục đích sử dụng.
2. Chuẩn hóa schema nhưng giữ bản gốc.
3. Phân loại độ nhạy và áp dụng quyền tối thiểu.
4. Phát hiện trùng lặp, xung đột, thiếu trường và dữ liệu lỗi thời.
5. Gắn provenance và chỉ chia sẻ trường cần thiết.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Không làm mất lịch sử hoặc provenance khi hợp nhất.
- Không trình bày dữ liệu cũ như hiện tại.
- Không tiết lộ dữ liệu nhạy cảm ngoài phạm vi.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
