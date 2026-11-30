<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Condition Evaluation Engine

<p align="center"><em>Đánh giá điều kiện khai báo mà không thay đổi state.</em></p>

Engine xác định, không phụ thuộc provider, được tách từ logic portal, tương tác NPC và campaign objective của Dungeon.

## API

- `evaluateConditions(conditions, context)` trả `{ matched, failures }`.
- `matchesConditions(conditions, context)` trả boolean.
- `evaluateGate(requirements, context)` trả trạng thái mở khóa, flag/knowledge còn thiếu và lỗi có cấu trúc.

Các trường hỗ trợ: `allFlags`, `anyFlags`, `noneFlags`, `allKnowledge`, `anyKnowledge`, `equals`, `minimum`, `maximum` và `noActiveChallenges`.

Engine chỉ đọc; không mutate state, load record, gọi model hay truy cập mạng.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
