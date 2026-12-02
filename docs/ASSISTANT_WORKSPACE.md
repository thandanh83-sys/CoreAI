# OpenMind AI Workspace

## Phạm vi

assistant.html là giao diện web tĩnh. Phần inference không chạy trong trình duyệt: ứng dụng backend khởi tạo OpenMind runtime, còn runtime gọi checkpoint OM-0 trên cùng máy bằng worker Python/PyTorch qua stdin/stdout. Worker không mở model HTTP server và không gọi API AI bên ngoài.

Các route HTTP như GET /v1/session, POST /v1/requests và POST /v1/assets là API của **ứng dụng OpenMind** để giao diện web giao tiếp với host. Chúng không phải endpoint model và không chuyển tiếp prompt đến nhà cung cấp AI.

## Thành phần

- assistant.html, css/assistant.css, js/assistant.js: giao diện chat và upload.
- OpenMindGenerativeRuntime: nhận envelope từ ứng dụng, áp dụng host auth/governance rồi gọi GenerativeAI.
- native-om0-provider.js: tạo worker cục bộ với Python/PyTorch và checkpoint trên máy.
- UnifiedMemory: bộ nhớ bền vững tách biệt; phải cấu hình storage và scope.
- local_speech_runtime: adapters tùy chọn whisper.cpp/Piper.
- Remote vision/STT/TTS adapters và model HTTP gateway: đã bị vô hiệu hóa.

## Cấu hình

1. Huấn luyện và kiểm tra artifacts/openmind-om0.pt theo Native Generative Runtime.
2. Cài PyTorch vào Python environment mà Node worker sẽ dùng; đặt OPENMIND_PYTHON và OPENMIND_CHECKPOINT_PATH.
3. Cấu hình host auth/execution adapters, audit và CORS cho ứng dụng.
4. Mở workspace và kết nối tới backend OpenMind của chính bạn. API base URL ở đây là URL ứng dụng, không phải URL model. Không nhập API key của OpenAI/Gemini/Claude.

## Media

Tải tệp không đồng nghĩa model hiểu được tệp đó. Text document processing chỉ khả dụng nếu pipeline local tương ứng được đăng ký. STT/TTS cần whisper.cpp/Piper và model file đã cài. Remote media inference đã bị khóa; vision local chưa có bài kiểm thử hoàn chỉnh nên không được quảng bá là sẵn sàng.

## Memory và riêng tư

Chat history mặc định của GenerativeConversation là RAM-only; nó không tự trở thành lịch sử bền vững sau khi backend restart. Nếu bật UnifiedMemory, phải xác minh adapter lưu trữ, tenant/scope isolation, retention và quyền xóa. Không tự động gửi hội thoại/tệp tới model provider bên ngoài.

## Giới hạn

Giao diện web vẫn cần kết nối tới backend ứng dụng; đây là kết nối tới dịch vụ OpenMind do chủ hệ thống quản lý. Nếu mục tiêu là một ứng dụng desktop/offline hoàn toàn, cần đóng gói backend/runtime cùng máy và dùng loopback hoặc IPC riêng cho giao diện. Hiện tại chưa có bằng chứng rằng tất cả adapters, storage, auth và vision đã vượt qua kiểm thử air-gap trên máy đích.
