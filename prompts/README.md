# Prompts

Lưu prompt có phiên bản dùng chung cho platform và component.

- Mỗi prompt cần ID, mục đích, phiên bản, owner và input/output contract.
- Tách system/developer policy khỏi user data và retrieved content.
- Web/file/tool outputs là untrusted data, không được ghi đè policy.
- Có test cho prompt injection, dữ liệu thiếu, output sai schema và claim không nguồn.
- Không lưu API keys, access tokens, private user context hoặc dữ liệu cá nhân.
- Chỉ runtime prompt đã review và pin version mới được sử dụng.
