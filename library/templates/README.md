<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Component Templates

<p align="center"><em>Bộ khung khởi tạo component mới — không phải implementation hoàn chỉnh.</em></p>

Sao chép template phù hợp vào category chức năng rồi đổi tên:

```text
component.json.example -> component.json
index.js.example       -> index.js
```

- **Agent template:** tuân theo `agentInfo` contract mà AgentRegistry yêu cầu.
- **Module template:** default export dành cho system, module, tool, model, provider hoặc adapter tổng quát.

Thay toàn bộ identifier, key, name, capability và description mẫu. Giữ `enabled: false` cho tới khi code, dependency và test được review.

```bash
npm --prefix library run catalog:build
npm --prefix library test
```

~~Copy template không đồng nghĩa component đã sẵn sàng để bật.~~

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
