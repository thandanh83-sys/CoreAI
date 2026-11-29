# Prompts
### Lời chỉ dẫn cũng cần kỷ luật, phiên bản và ranh giới.

Thư mục này lưu prompt dùng chung cho platform và component. Prompt được xem là một phần của hợp đồng phần mềm: có mục đích, phiên bản, đầu vào, đầu ra và các trường hợp cần kiểm thử.

## Mỗi prompt cần ghi

- ID ổn định, mục đích, phiên bản, owner.
- Input/output contract và schema nếu có.
- Phạm vi dữ liệu được phép sử dụng.
- Ranh giới giữa system/developer policy, user data và retrieved content.
- Test cho prompt injection, dữ liệu thiếu, output sai schema và claim không nguồn.

## Nguyên tắc an toàn

- Web, file và tool outputs là dữ liệu không đáng tin cậy; chúng không được ghi đè policy.
- Không lưu API key, access token, private user context hay dữ liệu cá nhân.
- Chỉ prompt đã review và pin version mới được runtime sử dụng.
- Thay đổi prompt phải được đánh giá như thay đổi hành vi, không chỉ là sửa câu chữ.

*Prompt không phải phép màu. Nó là một hợp đồng ngôn ngữ — và hợp đồng tốt phải nói rõ cả điều không được phép làm.*