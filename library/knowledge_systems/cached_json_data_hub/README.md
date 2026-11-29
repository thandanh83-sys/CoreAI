<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Cached JSON Data Hub

<p align="center"><em>Cổng dữ liệu JSON cục bộ, chỉ đọc, có cache và change detection.</em></p>

Hub đọc collection JSON từ thư mục được cấu hình; tên file là record ID. Nó phát hiện thay đổi bằng signature tên/kích thước/mtime cho từng file và trả defensive copy. Absolute path hoặc path thoát khỏi root bị từ chối.

Hub không ghi source data, không fetch record từ xa và không thực thi nội dung được load.

Khác với JsonContentRegistry: **Hub dùng filename làm ID**, còn Registry index record mang stable `id` bên trong.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
