<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Core Systems

<p align="center"><em>Các primitive runtime cục bộ dùng chung cho component cấp cao.</em></p>

## Thành phần

- `condition-engine` — đánh giá điều kiện khai báo trên flag, knowledge ID và typed value.
- `diagnostic-runner` — chạy health check do caller cung cấp và trả report có cấu trúc.
- `event-bus` — publish/subscribe không phụ thuộc provider.
- `lifecycle-state-machine` — giới hạn state transition theo danh sách hợp lệ.
- `local-agent-runtime` — kết nối quyết định cục bộ, persistence đã validate và tick do caller điều khiển.
- `python-runtime-adapter` — gọi local Python bridge đã review qua JSON I/O có giới hạn.
- `request-response-bus` — request/reply có correlation ID qua transport cục bộ được cung cấp.
- `file_identity_registry` + `identity_message_bus` — tra cứu ID tệp/participant, giao tiếp typed theo ID và optional durable outbox.
- `identity_runtime` — API hợp nhất `identify`, `getPermissions`, `checkPermission`, `sendMessage`, `sendTask`, `registerTaskHandler` và điều phối Master đa miền; quyền luôn do host cung cấp, mặc định từ chối khi thiếu quyết định.

Đây là primitive, **không phải distributed control plane**. Side effect phải được khai báo rõ và failure behavior phải có test.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
