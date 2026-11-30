<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Agent Contract Builder

<p align="center"><em>Dựng message có cấu trúc và kiểm tra output JSON.</em></p>

`buildAgentMessages()` nhận role/task, brief không đáng tin cậy, context không đáng tin cậy và JSON output schema; sau đó trả system/user message object cho runtime suy luận tương lai của OpenMind.

`validateStructuredOutput()` kiểm tra required field, JSON type cơ bản, key ngoài dự kiến, độ dài chuỗi tối thiểu và constraint của array.

Module không gọi model, provider, API, network, filesystem hay tool. Nó tạo contract và validation result; một component riêng đã review mới quyết định proposal có được chấp nhận hay không.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
