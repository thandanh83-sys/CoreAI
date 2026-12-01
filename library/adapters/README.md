<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Adapters

<p align="center"><em>Điểm nối giữa OpenMind và hệ thống do host sở hữu.</em></p>

Adapters định nghĩa ranh giới tích hợp. Chúng phải làm rõ transport, authorization và data contract thay vì giấu network behavior trong domain logic.

## Component hiện có

- `external-agent-adapter/` — kiểm tra envelope request/response có scope và chỉ đọc thông qua transport/authorization do host cung cấp.

## Runtime adapters đã bổ sung

- `model_gateway/` — HTTP model gateway tương thích Chat Completions, chỉ bind loopback, yêu cầu bearer secret do host quản lý và authorization callback cho từng model. Chỉ chuyển tiếp text generation; không phải CONNECT/SOCKS, TLS MITM hay proxy egress tổng quát.
- `platform_request_adapter/` — registry ingress cho `web`, `cli`, `ios`, `android` và `automation`. Mỗi nguồn phải có authenticator do host cung cấp; adapter không tin principal nằm trong request envelope.
- `external_agent_adapter/` — adapter agent bên ngoài chỉ đọc, dùng transport và authorization do host cấp.

Media processing nằm trong `library/data_and_model_adapters/media_capability_router/`. Router chỉ nhận asset reference, resolve asset trong tenant qua host callback, kiểm tra loại/hash/kích thước rồi gọi processor đã đăng ký. `TransformersJSPipelineAdapter` có thể làm processor khi host cài model runtime và đăng ký handler tương ứng.

## Trách nhiệm của host

Host kiểm soát egress allowlist, TLS, timeout, cancellation, tenant isolation và credential. Adapter không tự dò endpoint, đọc secret hay mở quyền network vô hạn.

**Adapter là điểm nối, không phải giấy phép truy cập.**

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
