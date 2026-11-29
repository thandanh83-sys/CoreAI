# Core Systems

Runtime cục bộ dùng chung: lifecycle, điều kiện, diagnostics, event và messaging.

## Component hiện có
- `condition-engine` — Evaluates declarative conditions over local flags, knowledge IDs and typed context values, returning structured failure reasons.
- `diagnostic-runner` — Runs caller-injected health checks sequentially and returns structured pass/fail/skip reports with cooperative cancellation and critical-check short-circuiting. It is not a sandbox or autonomous agent.
- `event-bus` — A small provider-independent publish/subscribe event hub with once listeners, unsubscribe handles and isolated listener errors.
- `lifecycle-state-machine` — A small deterministic state-transition controller with explicit allowed edges and transition subscribers.
- `local-agent-runtime` — Connects a local agent to validated state persistence, lifecycle control, bounded offline progression and explicit caller-driven ticks.
- `python-runtime-adapter` — Runs reviewed, repository-local Python component bridges through a bounded JSON stdin/stdout protocol.
- `request-response-bus` — Correlation-ID request/response messaging and typed subscriptions over an explicitly supplied local transport.

## Quy tắc phát triển
- Mỗi runtime component phải có `component.json`, entrypoint và test phù hợp.
- Không bật component chỉ để tăng số lượng; cập nhật catalog bằng `npm --prefix library run catalog:build`.
- Không thực thi mã trong `sources/`; chỉ sử dụng mã đã chuyển hóa và review.
