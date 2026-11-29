<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Bounded Task Memory

<p align="center"><em>Ghi lại metadata task tối thiểu với giới hạn retention.</em></p>

Component lấy cảm hứng từ mẫu MemoryEngine trong dự án Plants-vs.-Zombies.

## Dữ liệu được lưu

- Opaque task ID, agent key, outcome label và timestamp.
- Không lưu brief, full prompt, model output, API key hoặc secret.
- Retention được giới hạn bởi cấu hình `limit`.

Persistence, atomic replacement, schema check và backup recovery do VersionedStateStore đảm nhiệm. Các lời gọi `record` được tuần tự hóa trong một instance để tránh read-modify-write chồng lấn.

*Lưu ít hơn, đúng mục đích hơn.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
