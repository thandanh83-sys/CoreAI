# OpenMind Self-Hosted Assistant — Native Local Setup

## Nguyên tắc

OpenMind thực thi suy luận bằng checkpoint OM-0 nằm trên máy. Node.js nạp model qua worker Python/PyTorch và trao đổi bằng pipe nội bộ; không dùng Ollama, model server HTTP, OpenAI, Gemini, Claude, Hugging Face Inference hoặc API suy luận bên ngoài.

Các adapter HTTP tương thích nhà cung cấp AI, gateway model nội bộ và lệnh serve model đã bị vô hiệu hóa. Endpoint HTTP của ứng dụng web, nếu được triển khai, chỉ là ingress riêng của OpenMind; nó không forward inference đến một dịch vụ model.

## Sơ đồ thành phần

| Thành phần | Mã nguồn | Trạng thái |
|---|---|---|
| Language model | library/foundation_models/om0_model.py | OM-0 byte-level, tự khởi tạo; cần checkpoint được huấn luyện |
| Native worker | library/foundation_models/om0_worker.py | Nạp checkpoint và suy luận qua stdin/stdout |
| Node provider | library/data_and_model_adapters/model_provider_router/native-om0-provider.js | Local-only, không HTTP/fetch |
| Training | library/foundation_models/om0_training.py | Huấn luyện và lưu checkpoint local |
| Teacher data | library/foundation_models/teacher_data_pipeline.py | Self-generated từ OM-0 local, mẫu chờ người duyệt |
| Speech | library/data_and_model_adapters/local_speech_runtime/ | Tùy chọn whisper.cpp/Piper, cần cài binary/weights |
| Vision | Media router | Chưa có backend local được nghiệm thu; remote adapter đã tắt |
| Memory | library/memory_systems/unified_memory/ | Thành phần bộ nhớ riêng; không đồng nhất với chat history RAM |
| Governance | HostAgent/UnifiedRuntime | Action vẫn cần policy và xác thực tin cậy |

## 1. Cài dependency

Cần Node.js 18+ và Python. Cài PyTorch trong environment sẽ dùng bởi worker:

~~~bash
python -m venv .venv
~~~

Windows:

~~~powershell
.\.venv\Scripts\activate
python -m pip install torch
~~~

Linux/macOS:

~~~bash
source .venv/bin/activate
python -m pip install torch
~~~

Không cần cài Ollama hoặc tạo tài khoản AI. Với môi trường không Internet, cài wheel PyTorch và dependency từ kho nội bộ/offline trước khi ngắt mạng.

Đặt interpreter mà Node sẽ gọi:

~~~bash
export OPENMIND_PYTHON="$(command -v python)"
export OPENMIND_CHECKPOINT_PATH="$PWD/artifacts/openmind-om0.pt"
~~~

## 2. Huấn luyện model đầu tiên

OM-0 khởi tạo ngẫu nhiên, không có checkpoint pretrained. Chuẩn bị corpus UTF-8 có quyền sử dụng và train:

~~~bash
python library/foundation_models/openmind_lm.py train \
  --data ./training-data/om0 \
  --output ./artifacts/openmind-om0.pt \
  --steps 1000
~~~

Kiểm tra checkpoint:

~~~bash
python library/foundation_models/openmind_lm.py status --checkpoint ./artifacts/openmind-om0.pt
~~~

Một checkpoint hợp lệ chỉ chứng minh file/model có thể nạp, không chứng minh chất lượng câu trả lời. Cần validation, benchmark held-out, đánh giá tiếng Việt và kiểm tra an toàn trước khi dùng thực tế.

## 3. Chạy chat không cần model server

~~~bash
npm --prefix library run ai:health
npm --prefix library run ai:ask -- "Xin chào"
npm --prefix library run ai:chat
~~~

Node spawn worker với shell:false, Python isolated mode và stdio pipes. Không có HTTP listener cho model; không có fallback ra Internet. Biến endpoint/key cũ như OPENMIND_BASE_URL, OPENMIND_API_KEY và OPENMIND_MODEL_SERVER_TOKEN sẽ làm cấu hình bị từ chối.

## 4. Voice và memory

Voice chỉ khả dụng khi cài whisper.cpp + Piper và cung cấp đường dẫn binary/model tin cậy thông qua OPENMIND_WHISPER_EXECUTABLE, OPENMIND_WHISPER_MODEL_PATH, OPENMIND_PIPER_EXECUTABLE, OPENMIND_PIPER_MODEL_PATH. Adapter thực thi binary cục bộ, không tự tải model. Chưa được nghiệm thu audio end-to-end trên máy triển khai.

Remote vision/STT/TTS model adapter đã bị vô hiệu hóa. Có VLM OM-0 thử nghiệm qua CLI riêng, nhưng chưa tích hợp vào MediaCapabilityRouter, chưa có checkpoint được huấn luyện và chưa có bài kiểm thử offline end-to-end.

GenerativeConversation giữ history theo session trong RAM và mất khi process kết thúc. UnifiedMemory là subsystem riêng; phải kiểm tra storage adapter và scope của nó trước khi tuyên bố dữ liệu hội thoại được lưu bền vững.

## 5. Kiểm tra offline

Sau khi cài dependency, model và adapters cần thiết:

1. Tắt Wi-Fi/rút mạng hoặc áp dụng outbound deny ở firewall.
2. Khởi động lại máy và ứng dụng.
3. Chạy npm --prefix library run ai:health rồi ai:ask.
4. Kiểm tra dữ liệu local/history đã lưu và voice local nếu bật.
5. Quan sát process/socket/log để xác nhận không có egress.

CI unit tests không thay thế bài kiểm tra offline trên máy đích.

## 6. Giới hạn chưa thể đánh dấu hoàn thành

- Chưa có checkpoint OM-0 huấn luyện sẵn trong Git.
- Chưa có bằng chứng benchmark cho chất lượng trợ lý tổng quát.
- Vision model local chưa được nối end-to-end.
- Speech yêu cầu người dùng cài binary/model riêng.
- App auth/approval host adapters là lớp bảo mật của sản phẩm, không phải model inference; deployment có thể vẫn tích hợp identity/approval service bên ngoài tùy cấu hình. Muốn air-gap toàn bộ sản phẩm, cần các implementation local của các contract này.
