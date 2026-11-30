<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Governance Components

<p align="center"><em>Kiểm tra policy cục bộ trước hành động do host kiểm soát.</em></p>

Các component này là nền tảng policy cục bộ, **không phải một nền tảng identity/security hoàn chỉnh**.

- `scope_router/` — default-deny matching theo scope, principal, intent và capability.
- `safety_invariant_checker/` — preflight cho capability bị cấm, payload bounds, write approval metadata và network hostname allowlist.
- `audit_logger/` — journal metadata append-only cục bộ, có SHA-256 hash chain.

Host phải xác thực caller, gắn scope ID với identity tin cậy, xác minh approval và bảo vệ audit file/backup. Hash chain không phải chữ ký số hay remote ledger bất biến.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
