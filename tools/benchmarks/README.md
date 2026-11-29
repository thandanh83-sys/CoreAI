# CoreAI Benchmarks
### Đo lường để hiểu tiến bộ, không phải để hợp thức hóa lời hứa.

## Phạm vi

Thư mục này chứa các benchmark contract xác định cho nền tảng governance, memory, Skill Forge và Host Agent. Nó **không phải một dịch vụ thực thi benchmark độc lập**.

- `foundation-regression-suite.json` lưu ID, mô tả, metric và ngưỡng đạt tối thiểu.
- `scripts/validate-benchmarks.py` kiểm tra cấu trúc registry và các trường policy.
- JavaScript component tests vẫn là hợp đồng kiểm thử thực thi.
- Một benchmark runner bên ngoài có thể thu thập report và chuyển kết quả cho EvolutionEngine.

## Ranh giới an toàn

EvolutionEngine nhận benchmark runner do host inject. Host phải chạy candidate trong sandbox/worktree riêng đã được review, với policy filesystem và network phù hợp.

Các component trong repo không tự spawn process, tạo workspace tạm, sửa Git ref, sinh code hay merge pull request.

Một candidate không suy giảm chỉ được đánh dấu **đủ điều kiện để con người xem xét**. Kết quả benchmark không phải giấy phép publish, deploy hay mở rộng quyền.

*Con số có thể đo một lát cắt của năng lực; nó không thể thay con người chịu trách nhiệm cho toàn bộ hệ thống.*