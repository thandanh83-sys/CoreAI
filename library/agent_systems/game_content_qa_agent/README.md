<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Game Content QA Agent

<p align="center"><em>Kiểm định nội dung game theo dữ liệu đầu vào và contract cụ thể.</em></p>

Đây là agent QA xác định cho dữ liệu game do caller cung cấp.

## Phạm vi

- Kiểm tra contract JSON của Plant, Zombie và Level được hỗ trợ.
- Kiểm tra cross-reference khi caller cung cấp các collection liên quan.
- Trả về kết quả validation có cấu trúc để workflow khác xử lý.

Agent **không tạo hoặc viết lại nội dung**, không gọi model provider và không tự quét repository game. Input là bằng chứng; việc sửa dữ liệu phải thuộc một workflow riêng đã review.

~~Không tự động chỉnh sửa asset hay script game.~~

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
