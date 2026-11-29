<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Sequence Scheduler

<p align="center"><em>Điều phối các bước async tuần tự, có chờ, hủy và kiểm tra lượt chạy.</em></p>

Component trung lập provider được tách từ mẫu sequencing bất đồng bộ của WaveManager.

## Hành vi

- Caller cung cấp từng step dưới dạng function.
- Hỗ trợ ordered steps, wait/delay và kiểm tra active run.
- Cancellation trả kết quả có trạng thái `cancelled`.
- Lỗi thông thường của step được ném lại cho caller.
- Mỗi scheduler instance chỉ cho phép một run tại một thời điểm.

Scheduler không spawn entity và không hiểu khái niệm game wave. Quyền quyết định side effect thuộc workflow/host gọi nó.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
