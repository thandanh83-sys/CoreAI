<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Needs-Driven Utility Agent

<p align="center"><em>Lựa chọn hành động cục bộ dựa trên nhu cầu và cấu hình.</em></p>

Agent độc lập provider, được tách từ nền tảng Utility AI của dự án Dungeon. Contract tái sử dụng giữ logic nhu cầu/hành động nhưng không mang theo tên thú cưng hoặc lifecycle Godot.

## API chính

- `rankNeeds({ state, config })` — xếp hạng mục tiêu/hành động.
- `decideNextAction({ state, config })` — trả về hành động được chọn và bảng xếp hạng.
- `advanceState({ state, config, elapsedSeconds, offline })` — áp dụng suy giảm theo thời gian có giới hạn.
- `applyInteraction({ state, config, action, nowUnix })` — áp dụng hiệu ứng số được cấu hình.
- `capOfflineTime({ lastSeenUnix, nowUnix, maxOfflineHours })` — giới hạn thời gian offline.

Caller sở hữu state, config và lịch chạy. Agent không sở hữu database, không chạy nền, không thực hiện side effect bên ngoài và không gọi AI API.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
