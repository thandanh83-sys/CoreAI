<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Metric State Assessment Engine

<p align="center"><em>Chuyển các numeric metric thành điểm tổng hợp và nhãn phân loại.</em></p>

Engine xác định phân loại state do caller cung cấp. Hỗ trợ trọng số metric, hướng higher-is-better/lower-is-better và score band cấu hình.

Kết quả gồm aggregate score, label được chọn và giá trị từng metric sau chuẩn hóa.

Engine từ chối giá trị thiếu/không hữu hạn, range không hợp lệ, trọng số âm và band threshold trùng. Nó không gọi model, truy cập database hay thực hiện network I/O.

`NeedsDrivenUtilityAgent.assessState()` cung cấp capability tùy chọn; `LocalAgentRuntime.snapshot()` có thể kèm assessment khi cấu hình `stateAssessment`.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
