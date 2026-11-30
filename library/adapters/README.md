<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Adapters

<p align="center"><em>Điểm nối giữa OpenMind và hệ thống do host sở hữu.</em></p>

Adapters định nghĩa ranh giới tích hợp. Chúng phải làm rõ transport, authorization và data contract thay vì giấu network behavior trong domain logic.

## Component hiện có

- `external-agent-adapter/` — kiểm tra envelope request/response có scope và chỉ đọc thông qua transport/authorization do host cung cấp.

## Trách nhiệm của host

Host kiểm soát egress allowlist, TLS, timeout, cancellation, tenant isolation và credential. Adapter không tự dò endpoint, đọc secret hay mở quyền network vô hạn.

**Adapter là điểm nối, không phải giấy phép truy cập.**

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
