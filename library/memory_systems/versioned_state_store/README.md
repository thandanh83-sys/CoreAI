<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Versioned State Store

<p align="center"><em>Persistence JSON cục bộ với version, migration và backup recovery.</em></p>

## Đảm bảo của component

- Lưu JSON envelope có version.
- Ghi qua temporary file và flush trước khi thay primary.
- Giữ primary hợp lệ trước đó làm backup.
- Thử recovery từ primary, backup và temporary data.
- Áp dụng migration từng phiên bản một cách tường minh.
- Validate state khi load và save.

Component dùng Node.js built-ins; không có hosted database, network hay model provider.

Caller sở hữu data contract và validation rule. File **không được mã hóa bởi component này**; không lưu credential hoặc secret trong JSON thuần.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
