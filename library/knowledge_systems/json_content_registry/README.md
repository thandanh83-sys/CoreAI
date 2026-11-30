<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# JSON Content Registry

<p align="center"><em>Registry cục bộ xác định cho nội dung JSON có stable ID.</em></p>

## Contract

- Load thư mục JSON lồng nhau theo thứ tự alphabet.
- Yêu cầu mỗi record có `id` dạng string, không rỗng và ổn định.
- Hỗ trợ bucket như lore, entities, policies và knowledge.
- Duplicate ID xử lý theo policy `keep-first`, `replace` hoặc `error`.
- Trả defensive copy; hỗ trợ lookup, listing và tìm kiếm text/tag cơ bản.

Policy mặc định giữ record đầu tiên và báo duplicate phía sau. Registry không diễn giải field riêng của domain và không fetch nội dung từ xa.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
