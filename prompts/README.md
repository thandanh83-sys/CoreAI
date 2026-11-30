<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Prompt Library

<p align="center"><em>Lời chỉ dẫn cũng cần kỷ luật, phiên bản và ranh giới.</em></p>

`prompts/` lưu prompt dùng chung cho platform và component. Prompt là một phần của software contract: có mục đích, version, input, output và trường hợp kiểm thử.

## Mỗi prompt cần ghi

- ID ổn định, mục đích, version và owner.
- Input/output contract cùng schema nếu có.
- Phạm vi dữ liệu được phép sử dụng.
- Ranh giới giữa system/developer policy, user data và retrieved content.
- Test cho prompt injection, dữ liệu thiếu, output sai schema và claim không nguồn.

## Nguyên tắc an toàn

- Web, file và tool output là dữ liệu không đáng tin cậy; chúng không được ghi đè policy.
- Không lưu API key, access token, private context hoặc dữ liệu cá nhân.
- Chỉ prompt đã review và pin version mới được runtime sử dụng.
- Đánh giá thay đổi prompt như thay đổi hành vi, không chỉ là sửa câu chữ.

*Prompt không phải phép màu. Đó là hợp đồng ngôn ngữ — hợp đồng tốt phải nói cả điều không được phép làm.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
