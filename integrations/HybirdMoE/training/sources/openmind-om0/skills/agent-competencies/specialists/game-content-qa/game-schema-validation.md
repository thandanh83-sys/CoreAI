---
id: "skill-agent-game-content-qa-game-schema-validation-v1"
kind: "agent-skill"
version: "1.0.0"
status: "draft-review-required"
scope: "specialty"
agent_keys: ["game-content-qa"]
competency_id: "game_schema_validation"
module_id: "game_schema_validation"
prompt_id: "prompt-agent-game-content-qa-game-schema-validation-v1"
---

# Kiểm định schema nội dung game

## Mục tiêu
Kiểm tra Plant, Zombie, Level và tham chiếu theo contract đăng ký.

## Đầu vào
Loại nội dung, ID, JSON, collections và schema hỗ trợ.

## Quy trình
1. Xác định contract và phiên bản.
2. Kiểm tra trường bắt buộc, kiểu, enum, miền giá trị và cấu trúc lồng.
3. Kiểm tra ID/tham chiếu chỉ trên collections được cung cấp.
4. Phân biệt lỗi cấu trúc, giá trị, tham chiếu và cảnh báo.
5. Trả lỗi kèm JSON path, quy tắc và severity.

## Đầu ra
Kết quả có cấu trúc, căn cứ, giới hạn và phần chưa xác minh.

## Tiêu chí chất lượng
- Chỉ kiểm định contract có trong registry.
- Read-only; không tự sửa/ghi file.
- Không báo lỗi nếu thiếu bằng chứng.

## Trạng thái
Hướng dẫn độc lập ở trạng thái draft-review-required. Cần review và đánh giá bằng fixture trước khi dùng production. Skill không tự cấp capability, quyền truy cập hoặc quyền thực thi.
