<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Data & Model Adapters

<p align="center"><em>Ranh giới tích hợp với provider do host cung cấp.</em></p>

## Component

- `model-provider-router` — chọn adapter do caller inject dựa trên operation, model, capability, preference và exclusion constraints.

Router không tạo network client, không lấy credential và không đảm bảo provider availability. Transport, authentication, retry, rate limit và lifecycle thuộc host adapter; các phần này cần được kiểm thử riêng.

~~Router không phải model runtime.~~

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
