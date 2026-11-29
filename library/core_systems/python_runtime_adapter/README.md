<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Local Python Runtime Adapter

<p align="center"><em>Cầu nối JSON có giới hạn tới Python bridge cục bộ đã được review.</em></p>

Adapter chạy Python bridge nằm trong thư mục component bằng subprocess với argument array, JSON stdin/stdout có giới hạn, timeout và môi trường child-process được thu hẹp.

## Ranh giới bảo mật

- Không cài package, không tải code và không gọi model provider.
- Đây **không phải OS sandbox**. Process con vẫn mang quyền filesystem/network của process cha nếu code yêu cầu.
- Cần review source bridge trước khi bật.
- Prompt Linter hiện dùng operation allowlist và import module cục bộ cùng Python standard library.

Biến môi trường `COREAI_PYTHON` được giữ nguyên vì đó là tên cấu hình mà code hiện tại đọc; đây là tên tương thích kỹ thuật, không phải tên thương hiệu website.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
