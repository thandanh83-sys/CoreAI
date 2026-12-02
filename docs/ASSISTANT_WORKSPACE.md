# OpenMind AI Workspace

## Phạm vi

`assistant.html` là giao diện chat tĩnh, dùng chung canonical API của `OpenMindGenerativeRuntime`. Giao diện không tự chạy model trong trình duyệt và không giả lập câu trả lời khi API/model không sẵn sàng.

## Thành phần

- `assistant.html`, `css/assistant.css`, `js/assistant.js`: workspace giao diện tối, responsive, chat text, phiên hội thoại, upload tài liệu/ảnh/âm thanh theo loại máy chủ hỗ trợ.
- `GET /v1/session`: xác thực qua host adapter và trả principal tối thiểu để frontend gắn đúng actor vào request.
- `POST /v1/requests`: gửi envelope chuẩn vào `runtime.handle()`.
- `POST /v1/assets?mediaType=image|audio|document`: upload đã xác thực, trả opaque asset reference.
- CORS chỉ mở cho origin được liệt kê trong `OPENMIND_ALLOWED_ORIGINS`.

## Cấu hình

1. Triển khai API theo [deploy/README.md](../deploy/README.md). Cần host adapter xác thực thật, audit PostgreSQL, checkpoint OM-0 đã huấn luyện và các extension cần thiết.
2. Đặt `OPENMIND_ALLOWED_ORIGINS` bằng danh sách origin frontend chính xác, phân tách dấu phẩy. Ví dụ GitHub Pages: `https://thandanh83-sys.github.io`. Không thêm dấu `/` cuối.
3. Trong trang [AI Workspace](../assistant.html), mở Cài đặt, nhập API base URL (ví dụ `https://api.example.com`). Nếu host adapter dùng bearer token, nhập token cho tab hiện tại.
4. Chọn “Lưu & kết nối”. UI gọi `GET /v1/session` để lấy principal đã xác thực. Sau đó gửi chat qua `POST /v1/requests`.

Token nhập ở UI chỉ được giữ trong bộ nhớ của tab; chỉ API base URL được lưu cục bộ. Credential model luôn ở máy chủ. Nếu API dùng cookie phiên, yêu cầu HTTPS và cấu hình cookie/CORS phù hợp.

## Model server native của OpenMind

Runtime mặc định không gọi Ollama, OpenAI, Groq, Hugging Face Inference API hay dịch vụ suy luận bên ngoài. `ModelProviderRouter` trỏ tới OM-0 của OpenMind: `http://127.0.0.1:8765/v1` khi chạy cùng máy; Docker Compose dùng riêng hostname nội bộ `om0-model:8765` trên private network và bearer token do host quản lý.

Huấn luyện checkpoint bằng corpus bạn có quyền sử dụng, sau đó chạy `python -m foundation_models.openmind_lm status --checkpoint artifacts/openmind-om0.pt` để xác minh. Chỉ khi trạng thái checkpoint hợp lệ mới khởi chạy server bằng `python -m foundation_models.openmind_lm serve --checkpoint artifacts/openmind-om0.pt --host-port 8765`. Với triển khai container, đặt checkpoint tại `OPENMIND_OM0_CHECKPOINT_DIR/openmind-om0.pt` và cấu hình `OPENMIND_MODEL_SERVER_TOKEN`. Server bắt buộc bearer token khi bind ngoài loopback.

OM-0 hiện là mô hình byte-level nhỏ, tự khởi tạo và tự huấn luyện; starter corpus trong repo chỉ phục vụ thử nghiệm, không chứng minh chất lượng trợ lý cấp thương mại. Không có checkpoint huấn luyện sẵn được commit. Vì vậy API trả trạng thái lỗi nếu checkpoint chưa tồn tại thay vì giả vờ model đã sẵn sàng.

## Voice local với whisper.cpp và Piper

OpenMind có adapter local tại [`library/data_and_model_adapters/local_speech_runtime/`](../library/data_and_model_adapters/local_speech_runtime/). Adapter đăng ký vào `MediaCapabilityRouter` hiện có, không tạo một pipeline hội thoại riêng.

1. Cài whisper.cpp và Piper trên máy/container API bằng quy trình quản lý phần mềm của bạn; tự xác minh nguồn binary, checksum và license.
2. Đặt các biến `OPENMIND_WHISPER_EXECUTABLE`, `OPENMIND_WHISPER_MODEL_PATH`, `OPENMIND_PIPER_EXECUTABLE`, `OPENMIND_PIPER_MODEL_PATH` trong môi trường host. Các đường dẫn phải là đường dẫn tuyệt đối bên trong container API.
3. Giữ `OPENMIND_MEDIA_ENABLED=true` và cấu hình asset storage. Nếu đặt một trong bốn biến local speech thì phải đặt đủ cả bốn; host adapter sẽ từ chối cấu hình thiếu.
4. Khởi động lại API và chạy thử audio end-to-end. Adapter local được ưu tiên hơn adapter tương thích OpenAI cho tác vụ STT/TTS.

Adapter gọi executable trực tiếp, không dùng shell, không tự tải model, giới hạn kích thước và thời gian xử lý, dùng thư mục tạm riêng và xóa dữ liệu tạm sau mỗi lần gọi. Chỉ host được tin cậy mới được cấu hình executable/model path; tuyệt đối không nhận các đường dẫn này từ request của trình duyệt.

Tích hợp này cung cấp local STT và local TTS ở tầng media. Nó **không** tự cài binary/model, không triển khai wake word/openWakeWord, và không khiến LLM tự động chạy local. Phần LLM text có thể chạy hoàn toàn trong OM-0 server nội bộ; STT/TTS vẫn là adapter riêng và chưa phải mô hình speech do OpenMind tự huấn luyện.

Chạy riêng bộ kiểm thử adapter:

```bash
npm --prefix library run test:speech
```

## Chạy local

Chạy model server tương thích OpenAI trên máy host theo [AI Generative Runtime](AI_GENERATIVE_RUNTIME.md), sau đó khởi chạy API bằng host adapter thật đã cấu hình. Docker Compose sẽ khởi chạy service OM-0 riêng trên private network; checkpoint phải được huấn luyện và mount trước khi deploy. Không dùng dummy authenticator hoặc mock approval để bật production. API hiện không tự động cung cấp danh tính người dùng hoặc quyền thực thi nếu host chưa cấu hình.

## Trạng thái và giới hạn hiện tại

- Conversation memory của generative runtime mặc định là in-memory; lịch sử UI chỉ tồn tại trong tab đang mở.
- Upload chỉ chấp nhận PNG/JPEG/WebP/GIF, MPEG/WAV/OGG/WebM và plain text/Markdown/CSV/JSON theo API hiện tại. PDF/video không được frontend tuyên bố hỗ trợ.
- Xử lý ảnh/âm thanh yêu cầu media adapter tương ứng được cấu hình trên host. Có asset storage không đồng nghĩa đã có model vision/transcription.
- Giao diện chỉ hỗ trợ trả lời hội thoại `generative.reply`; lập kế hoạch và thực thi tác vụ vẫn cần luồng phê duyệt riêng, chưa được bật trong composer.
- Readiness xanh không thay thế kiểm thử inference thực tế; phải xác minh model/provider thật trên môi trường triển khai.


## Ghi âm giọng nói trên workspace

Workspace có nút ghi âm tùy chọn trong composer. Trình duyệt chỉ xin quyền micro sau thao tác rõ ràng của người dùng; nhấn lần nữa để dừng. Bản ghi được thêm vào danh sách tệp đính kèm, sau đó người dùng chủ động gửi như một audio asset qua endpoint đã xác thực. Hỗ trợ ghi âm phụ thuộc vào `MediaRecorder`, quyền micro và HTTPS (hoặc localhost).

Đây là **capture phía trình duyệt**, không phải STT chạy cục bộ. Việc phiên âm yêu cầu `OPENMIND_MEDIA_ENABLED=true` hoặc một host audio adapter tương đương được cấu hình và kiểm tra thực tế. API xử lý audio theo hợp đồng modality hiện có; nếu thiếu adapter, request phải trả lỗi unavailable thay vì giả lập phiên âm. Chưa có bằng chứng repository đã cài whisper.cpp, piper-tts hay openWakeWord; các tích hợp đó vẫn là công việc riêng, cần dependency/model/license review và smoke test trên host.
