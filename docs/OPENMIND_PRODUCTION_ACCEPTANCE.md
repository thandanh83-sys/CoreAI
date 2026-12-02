# OpenMind — Offline AI Runtime Acceptance

## Phạm vi

Tiêu chuẩn này kiểm tra inference AI cục bộ, không đánh đồng API ingress của ứng dụng với API inference của nhà cung cấp model.

## Thay đổi trong repository

| Hạng mục | Trạng thái trong source |
|---|---|
| Canonical inference backend | Native OM-0 checkpoint |
| Node-to-model transport | Private stdin/stdout pipe, không HTTP |
| Remote OpenAI-compatible text provider | Disabled |
| Anthropic/Claude provider | Disabled |
| Hybrid MoE HTTP inference/server | Disabled |
| Remote vision/STT/TTS provider | Disabled |
| Ollama teacher-data HTTP | Removed; teacher pipeline dùng local OM-0 checkpoint |
| Hugging Face Hub model/dataset fetch | Removed; model/dataset files được cài thủ công |
| Container model server | Removed; checkpoint mount trực tiếp vào generative-api |
| API key/model URL env | Rejected by runtime/preflight |
| Trained OM-0 checkpoint in Git | Not present |

## Điều kiện kiểm thử trên máy đích

1. Cài Node.js, Python, PyTorch và mọi local binary/model asset cần dùng.
2. Huấn luyện checkpoint OM-0 từ corpus có quyền sử dụng; lưu hash và metrics.
3. Cấu hình OPENMIND_CHECKPOINT_PATH, OPENMIND_PYTHON và OPENMIND_DEVICE.
4. Xóa API key, model URL, model server token và mọi cấu hình provider bên ngoài.
5. Ngắt Internet hoàn toàn và restart máy/ứng dụng.
6. Chạy ai:health và ai:ask; xác nhận worker nạp đúng checkpoint và trả lời.
7. Kiểm tra conversation memory, persistent memory và dữ liệu đã lưu sau restart.
8. Kiểm tra local speech nếu bật; vision chỉ được đánh dấu đạt khi có local backend và test thực tế.
9. Quan sát network egress của tiến trình Node/Python; xác nhận không có kết nối ra dịch vụ AI.

## Điều kiện production riêng

Ứng dụng vẫn có lớp HTTP ingress cho giao diện web. Host authentication, approval, database, execution adapters, TLS, backup và monitoring là các thành phần ứng dụng/bảo mật riêng. Nếu chúng dùng OIDC hoặc approval service bên ngoài thì toàn bộ sản phẩm chưa air-gapped, dù model inference không gọi ra ngoài. Muốn air-gap hoàn toàn phải cung cấp auth/approval/storage local, đồng thời giữ fail-closed và kiểm thử security.

## Chưa được tuyên bố hoàn tất

- Chưa có checkpoint OM-0 được train và benchmark chứng minh chất lượng.
- Chưa chạy thử nghiệm offline trên máy người dùng.
- Chưa chứng minh không có egress bằng packet/process monitoring.
- Vision local chưa hoàn tất; speech phụ thuộc binary/model cài thủ công.
- Chat history của GenerativeConversation mặc định là RAM-only; cần xác minh persistent memory adapter.
- CI sau các commit mới cần chạy và phải đạt trước khi chấp nhận merge/deploy.

Source code phản ánh thiết kế mục tiêu và các chặn đường API AI. Nó không thay thế kết quả nghiệm thu trên phần cứng/host thực tế.
