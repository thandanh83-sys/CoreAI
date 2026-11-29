<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Local Agent Runtime Coordinator

<p align="center"><em>Kết nối các component cục bộ mà không mang theo lifecycle của Godot.</em></p>

## Nền tảng kết nối

- NeedsDrivenUtilityAgent và UtilityEngine cho quyết định xác định.
- VersionedStateStore cho load/save state đã validate và backup recovery.
- LifecycleStateMachine cho trạng thái runtime tường minh.

## Contract runtime

Host gọi `initialize()`, sau đó tự điều khiển `tick(elapsedSeconds)`. Không tạo timer ẩn hay background loop. Offline elapsed time được giới hạn trước khi áp dụng decay cấu hình. Interaction chỉ nhận action trong allowlist và được persist sau thay đổi state. `snapshot()` trả defensive copy.

Caller quyết định ý nghĩa hành động được chọn. Coordinator không gọi model, không truy cập network và không thực thi action tùy ý.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
