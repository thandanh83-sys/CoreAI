# Solver/Reviewer — Local-Only Status

## Trạng thái

Mẫu Solver/Reviewer từng mô tả một Solver local tương thích OpenAI và một Reviewer Claude. Thiết kế đó **không còn được bật** trong kiến trúc OpenMind local-only:

- Anthropic/Claude provider factory trả lỗi EXTERNAL_AI_PROVIDER_DISABLED.
- OpenAI-compatible provider factory trả lỗi HTTP_MODEL_INFERENCE_DISABLED.
- Hybrid MoE HTTP provider và model server cũng bị vô hiệu hóa.
- Canonical runtime chỉ đăng ký native OM-0 qua worker Python/PyTorch và private stdio.

## Hiện trạng

createHybridSolverReviewer vẫn là bộ điều phối nhận các solver/reviewer được inject để kiểm thử kiến trúc hoặc dùng nội bộ. Việc tạo một bộ điều phối không làm cho provider bên ngoài được bật. Canonical OpenMind runtime không cấu hình Claude hoặc OpenAI.

Chỉ xem một Solver/Reviewer là native khi cả hai model đều đã có local weights, local runtime, license/provenance rõ ràng, không mở HTTP inference endpoint và có kiểm thử offline. Không được gán nhãn một provider bên ngoài là local chỉ vì server proxy nằm trên localhost.
