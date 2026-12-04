# OpenMind Native Generative Runtime

## Kiến trúc hiện hành

OpenMind chỉ bật một backend sinh ngôn ngữ: **OM-0 của OpenMind**, nạp checkpoint tại máy và chạy bằng PyTorch trong worker Python riêng. Node.js giao tiếp với worker bằng stdin/stdout JSON Lines (pipe của tiến trình), không gọi HTTP để suy luận.

- native-om0-provider.js: adapter local-only; nạp checkpoint và giữ worker để tái sử dụng.
- om0_worker.py: nạp model, sinh token và trả kết quả qua pipe nội bộ.
- runtime.js: chỉ chấp nhận model openmind-om0; từ chối API key, endpoint HTTP, transport fetch và cấu hình Hybrid MoE HTTP.
- OpenAI-compatible provider, Anthropic adapter, remote media adapter và model HTTP gateway đã bị khóa.
- om0_server.py không còn tạo HTTP listener. Lệnh serve đã bị gỡ khỏi CLI.

HTTP của generative-api/server.js (nếu bật) là ingress của chính ứng dụng để giao diện gửi request, **không phải model server**. Lời gọi từ Node tới model vẫn dùng pipe nội bộ.

## 1. Chuẩn bị môi trường

Cần Node.js 18+ và Python có PyTorch. Cài PyTorch trong môi trường Python sẽ được worker sử dụng:

~~~bash
python -m pip install torch
~~~

Trong Windows, dùng python; Linux/macOS có thể dùng python3. Đặt OPENMIND_PYTHON thành đường dẫn tuyệt đối tới interpreter nếu môi trường có nhiều Python.

## 2. Huấn luyện checkpoint OM-0

OM-0 khởi tạo ngẫu nhiên. Repository không kèm checkpoint đã huấn luyện và không tự tải trọng số. Chuẩn bị corpus UTF-8 mà bạn sở hữu hoặc được cấp phép:

~~~bash
python library/foundation_models/openmind_lm.py train \
  --data ./training-data/om0 \
  --output ./artifacts/openmind-om0.pt \
  --steps 1000
~~~

Kiểm tra checkpoint:

~~~bash
python library/foundation_models/openmind_lm.py status \
  --checkpoint ./artifacts/openmind-om0.pt
~~~

Không dùng một lần chạy thành công hoặc checkpoint tồn tại làm bằng chứng model đã đạt chất lượng trợ lý tổng quát. Hãy giữ tập validation độc lập, ghi cấu hình/seed/dataset hash, loss và benchmark trước khi đánh giá chất lượng.

## 3. Khởi chạy native runtime

~~~bash
export OPENMIND_PYTHON="$(command -v python)"
export OPENMIND_CHECKPOINT_PATH="$PWD/artifacts/openmind-om0.pt"
export OPENMIND_DEVICE=auto

npm --prefix library run ai:health
npm --prefix library run ai:chat
npm --prefix library run ai:assistant
npm --prefix library run ai:ask -- "Giải thích một khái niệm."
~~~

Trên PowerShell:

~~~powershell
$env:OPENMIND_PYTHON = (Get-Command python).Source
$env:OPENMIND_CHECKPOINT_PATH = (Resolve-Path .\artifacts\openmind-om0.pt).Path
$env:OPENMIND_DEVICE = "auto"
npm --prefix library run ai:health
~~~

ai:health nạp checkpoint thật vào worker. Nếu file thiếu, hỏng, PyTorch chưa cài hoặc worker không khởi tạo được, trạng thái là unavailable; runtime không fallback sang mạng.

Biến hợp lệ: OPENMIND_MODEL=openmind-om0, OPENMIND_CHECKPOINT_PATH, OPENMIND_PYTHON, OPENMIND_DEVICE, OPENMIND_TIMEOUT_MS, OPENMIND_MAX_TOKENS. Các biến OPENMIND_API_KEY, OPENMIND_MODEL_SERVER_TOKEN, OPENMIND_BASE_URL và OPENMIND_HYBRID_MOE_BASE_URL bị từ chối.

## 4. Teacher-data pipeline ngoại tuyến

Teacher pipeline có thể tạo ví dụ từ một checkpoint OM-0 đã huấn luyện. Đây là self-distillation thử nghiệm, không phải một teacher mạnh hơn và không bảo đảm nâng chất lượng:

~~~bash
python library/foundation_models/teacher_data_pipeline.py generate \
  --checkpoint ./artifacts/openmind-om0.pt \
  --prompts library/foundation_models/general_agent_competency_prompts.jsonl \
  --output ./training-data/agents/om0-candidates.jsonl
~~~

Mọi mẫu bắt đầu ở trạng thái pending. Người duyệt phải kiểm tra độ đúng, nguồn, quyền sử dụng, dữ liệu cá nhân và an toàn trước khi phê duyệt. OM-0 chỉ đọc các dòng approved có reviewer và provenance/hash hợp lệ.

## 5. Phạm vi modality, memory và agent

- **Text:** modality duy nhất nằm trong phạm vi runtime hiện tại.
- **Audio / image / video:** **FROZEN**. Không đăng ký adapter, cài model phụ, tạo API hay thực thi pipeline cho các modality này. Mã nguồn thử nghiệm chỉ được giữ làm tài liệu/tham chiếu và không được mô tả là tính năng sẵn sàng.
- **Memory:** ai:chat giữ history trong RAM; ai:assistant nối UnifiedMemory ledger cục bộ với lexical recall và ghi dữ liệu tại ~/.openmind/memory.json theo mặc định (có thể đổi bằng OPENMIND_MEMORY_PATH).
- **Agent actions:** model chỉ tạo nội dung/kế hoạch đề xuất. Quyền thực thi vẫn thuộc HostAgent, policy, authorization và approval.

## 6. Kiểm thử và nghiệm thu

~~~bash
npm --prefix library test
python -m unittest discover -s library/foundation_models -p 'test_*.py' -v
~~~

Bài nghiệm thu offline phải chạy trên máy đã cài dependency và checkpoint thật: ngắt mạng, khởi động lại ứng dụng, chạy ai:health và ai:ask, kiểm tra history/memory đã lưu, sau đó giám sát egress. Không kiểm thử hoặc bật STT/TTS, vision hay video vì các modality này đang FROZEN. Kiểm thử code không tự chứng minh môi trường người dùng không phát sinh lưu lượng mạng.

**Trạng thái trung thực:** mã runtime và đường đi nội bộ đã được chuyển sang local stdio; repository không có checkpoint OM-0 đã huấn luyện, chưa chứng minh chất lượng hội thoại hoặc bài thử nghiệm ngắt Internet trên máy đích. VLM và speech entrypoints đã bị khóa, không thuộc runtime hiện tại.
