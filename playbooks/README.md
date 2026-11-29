# Playbooks
### Bản nhạc của quy trình: có nhịp, có điểm dừng, có người chịu trách nhiệm.

Playbook mô tả một quy trình có thể tái sử dụng theo use case. Nó là bản thiết kế tác vụ, không phải runtime code và cũng không tự có quyền thực thi.

## Một playbook cần mô tả

- Mục tiêu và điều kiện hoàn tất.
- Đầu vào, giả định và dữ liệu không được tin cậy.
- Capability/component cần gọi.
- Các bước, dependency và thứ tự thực hiện.
- Điều kiện dừng, retry, timeout và xử lý lỗi.
- Điểm cần human approval.
- Nguồn tham chiếu và output contract.

## Ranh giới

Playbook chỉ được thực thi khi có workflow/supervisor được phê duyệt, capability được cấp và policy ở host cho phép. Việc một quy trình được viết ra không có nghĩa nó đã được đăng ký hoặc có thể chạy.

*Quy trình tốt không chỉ biết phải đi đâu; nó còn biết khi nào phải dừng lại.*