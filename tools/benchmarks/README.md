<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Benchmark Contracts

<p align="center"><em>Đo lường để hiểu tiến bộ, không phải để hợp thức hóa lời hứa.</em></p>

## Phạm vi

Thư mục này lưu benchmark contract cho governance, memory, Skill Forge và Host Agent. Đây **không phải dịch vụ thực thi benchmark độc lập**.

- `foundation-regression-suite.json` — ID, mô tả, metric và ngưỡng đạt tối thiểu.
- `registered-agent-competency-regression-suite.json` — ma trận held-out riêng cho 5 Agent đã đăng ký; không bao gồm bot, model, provider, master profile hoặc Generative Runtime.
- `scripts/validate-benchmarks.py` — kiểm tra cấu trúc registry và policy field.
- JavaScript component test vẫn là hợp đồng kiểm thử thực thi.
- Runner bên ngoài có thể thu thập report rồi chuyển kết quả cho EvolutionEngine.

## Ranh giới an toàn

EvolutionEngine nhận benchmark runner do host inject. Host phải chạy candidate trong sandbox/worktree riêng đã được review, với policy filesystem và network phù hợp.

Component trong repository không tự spawn process, tạo workspace tạm, sửa Git ref, sinh code hay merge pull request.

Candidate không suy giảm chỉ được đánh dấu **đủ điều kiện để con người xem xét**. Benchmark không cấp phép publish, deploy hay mở rộng quyền.

*Con số đo một lát cắt của năng lực; nó không thể thay con người chịu trách nhiệm cho toàn hệ thống.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
