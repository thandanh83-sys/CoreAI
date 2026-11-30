<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Playbooks

<p align="center"><em>Bản nhạc của quy trình: có nhịp, có điểm dừng và người chịu trách nhiệm.</em></p>

Playbook mô tả một quy trình có thể tái sử dụng theo use case. Nó là bản thiết kế tác vụ, không phải runtime code và không tự có quyền thực thi.

## Một playbook cần mô tả

- Mục tiêu và điều kiện hoàn tất.
- Đầu vào, giả định và dữ liệu không đáng tin cậy.
- Capability/component cần gọi.
- Các bước, dependency và thứ tự thực hiện.
- Điều kiện dừng, retry, timeout và xử lý lỗi.
- Điểm cần human approval.
- Nguồn tham chiếu và output contract.

## Ranh giới

Playbook chỉ chạy khi workflow/supervisor được phê duyệt, capability đã cấp và policy phía host cho phép.

*Quy trình tốt không chỉ biết phải đi đâu; nó còn biết khi nào phải dừng lại.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
