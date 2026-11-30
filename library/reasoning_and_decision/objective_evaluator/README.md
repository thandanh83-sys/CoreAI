<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Objective Evaluation Engine

<p align="center"><em>Đánh giá tiến độ mục tiêu theo điều kiện khai báo.</em></p>

Core độc lập provider, được chuyển hóa từ campaign objective tracker của Dungeon.

## API

- `evaluateObjectives(objectives, context, { resolvers })` trả status theo objective, structured failures và summary tiến độ bắt buộc.
- Objective có thể dùng `when` hoặc `conditions` theo schema Condition Engine.
- Domain-specific type cần resolver do caller cung cấp.
- `createDungeonObjectiveResolvers()` là adapter tùy chọn cho năm loại objective của Dungeon.

Evaluator chỉ đọc. Nó không mutate campaign state, không trao reward, đổi flag, gọi agent hay gọi model.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
