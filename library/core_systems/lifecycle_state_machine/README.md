<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Lifecycle State Machine

<p align="center"><em>Kiểm soát vòng đời qua các chuyển trạng thái đã khai báo.</em></p>

State machine độc lập provider, được tách từ mẫu state/transition trong GameManager của Dungeon.

Dùng cho vòng đời như `idle → running → completed/failed`. Chỉ transition đã khai báo mới được chấp nhận; subscriber nhận thông báo về transition hợp lệ. Cạnh không hợp lệ bị từ chối và không thay đổi state.

Component không quản lý cửa sổ, rendering, background execution hay application scheduling. Những phần đó thuộc host.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
