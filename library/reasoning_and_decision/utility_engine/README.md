<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Utility Decision Engine

<p align="center"><em>Chấm điểm và xếp hạng hành động cục bộ bằng rule có thể kiểm tra.</em></p>

## Khả năng

- Chấm điểm mục tiêu đã cấu hình bằng threshold và utility weight.
- Xếp hạng action với tie-breaking ổn định.
- Áp dụng time-based metric decay và state change có giới hạn.
- Áp dụng numeric effect đã cấu hình.
- Giới hạn elapsed offline time.

Ví dụ:

```js
import { chooseAction } from "./index.js";

const decision = chooseAction(
  { focus: 20, energy: 70 },
  [
    { id: "restore-focus", action: "focus-break", metric: "focus", threshold: 45, weight: 1.2 },
    { id: "restore-energy", action: "rest", metric: "energy", threshold: 40, weight: 1.0 }
  ]
);
```

Engine chỉ chấm state và goal do caller cung cấp. Nó không tự nghĩ ra objective, không thực thi action, không dùng model provider và không truy cập network.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
