# OpenMind Generative AI Runtime

## Trạng thái

OpenMind có generative runtime trong Node.js: provider HTTP tương thích OpenAI Chat Completions, GenerativeAI, GenerativeConversation, GenerativePlanCreator, OpenMindMaster, shared Core và các cổng kiểm soát của HostAgent.

Runtime không mang kèm trọng số LLM. Muốn sinh ngôn ngữ thực tế, máy host phải chạy một model server tương thích. Không có server/model thì lời gọi trả trạng thái provider unavailable; hệ thống không tạo câu trả lời giả lập.

## 1. Chuẩn bị model server cục bộ

Ví dụ với Ollama:

1. Cài Ollama từ trang chính thức và khởi chạy server.
2. Tải một model phù hợp phần cứng. Ví dụ model OpenAI open-weight có trên Ollama:

   ~~~bash
   ollama run gpt-oss:20b
   ~~~

3. Model server cung cấp OpenAI-compatible API tại http://127.0.0.1:11434/v1.

gpt-oss:20b trên Ollama được niêm yết khoảng 14 GB dung lượng tải. Đây không phải cam kết RAM tối thiểu hay tốc độ trên mọi máy. Cấu hình thực tế tùy RAM/VRAM, hệ điều hành, runtime và context length.

## 2. Khởi tạo Master

Trong môi trường Node.js 18+:

~~~js
import { createOpenMindMaster } from "./library/agent_systems/registry.js";

const master = await createOpenMindMaster({
  openAICompatible: {
    id: "ollama-local",
    baseURL: "http://127.0.0.1:11434/v1",
    model: "gpt-oss:20b",
    timeoutMs: 120000,
    maxTokens: 2048
  }
});
~~~

Không cần API key cho Ollama local. Với endpoint remote, bắt buộc HTTPS và host phải inject apiKey từ secret manager/environment; tuyệt đối không ghi khóa vào Git hay frontend.

Nếu đã có router/provider riêng, truyền modelProviderRouter hoặc providers thay cho openAICompatible.

## 3. Sinh câu trả lời và hội thoại

~~~js
import { openMindCore } from "./library/core_systems/component_registry.js";

const ai = openMindCore.getService("generativeAI");
const conversation = openMindCore.getService("generativeConversation");

const oneShot = await ai.generate({
  prompt: "Giải thích ngắn gọn OpenMind làm gì."
});

const turn = await conversation.reply({
  sessionId: "local-session-001",
  message: "OpenMind có những lớp điều phối nào?"
});

console.log(oneShot.text);
console.log(turn.message);
~~~

History được giữ trong RAM, tách theo sessionId, giới hạn số message/session và mất khi process dừng. clear(sessionId) xóa một session; clearAll() xóa toàn bộ session trong process.

## 4. Sinh kế hoạch và thực thi qua Master

~~~js
const draft = await master.plan({
  intent: "research-topic",
  text: "Tìm và đối chiếu thông tin trong kho kiến thức nội bộ."
});

// Chỉ sau khi hệ thống phê duyệt plan bằng verifier đáng tin cậy:
const result = await master.run(goal, {
  principal,
  input,
  planApproval,
  signal
});
~~~

master.plan() chỉ trả candidate DAG planned_not_started. master.run() chỉ tiếp tục nếu verifyPlanApproval xác nhận. HostAgent vẫn yêu cầu policy, authorization và approval thích hợp; không đưa model output thẳng thành quyền thực thi.

Factory không bật quyền ghi mặc định. Host phải cấu hình verifier, principal, policy resolver, authorization và service audit/safety phù hợp cho ứng dụng.

## 5. Kiểm tra runtime

- Kiểm tra model server riêng trước khi chạy ứng dụng, ví dụ gọi /v1/models hoặc test một chat completion.
- Dùng core.getService("modelProviderRouter").list() để xem adapter đã đăng ký.
- Gọi ai.generate() với yêu cầu đơn giản; kiểm tra ok, providerId, model, usage.
- Gọi conversation.reply() hai lượt cùng session và xác nhận lượt hai nhận history.
- Gọi master.plan() rồi kiểm tra mọi node chỉ dùng capability từ catalog.
- Chỉ bật master.run() sau khi xác minh approval/policy/authorization.

## 6. Ranh giới bảo mật

- Không mở model server local ra mạng công cộng. Mặc định provider chỉ chấp nhận HTTP loopback; remote phải HTTPS.
- Không gửi dữ liệu cá nhân, bí mật hoặc tài liệu nhạy cảm tới model server chưa được tin cậy.
- Không đưa API key vào trình duyệt, file cấu hình commit, nhật ký hoặc test fixture.
- Không tự động retry/failover, không tự chạy code do model sinh ra và không xem nội dung model trả về là policy.
- Output model là dữ liệu không đáng tin cậy. DAG phải được xác thực; kế hoạch cần duyệt; action phải qua HostAgent.
- Conversation memory hiện là ephemeral in-memory, không phải bộ nhớ bền vững hay multi-user database.

## Điều chưa thể xác nhận từ repository

Repository có code để kết nối provider, nhưng không thể xác minh máy host đã cài model server, đã tải trọng số, đủ bộ nhớ hoặc inference latency/chất lượng đạt yêu cầu. Chỉ đánh dấu runtime hoạt động sau khi chạy smoke test với model thật trên máy triển khai.


## Mở rộng kiến trúc: Master network, Core phân tầng và OM-0

### Nguồn discovery duy nhất

CATALOG/index.json là nguồn dữ liệu runtime duy nhất. Mảng runtime_components mô tả component/agent, entrypoint và capability; master_profiles mô tả Master chính cùng các Master chuyên trách; core_profiles mô tả Core gốc và Core con; models chứa metadata model native.

Registry nạp entrypoint trực tiếp từ runtime_components, không đọc component.json. Các component.json cũ được giữ làm metadata tương thích, không còn là nguồn discovery. Script catalog:build chỉ sinh catalog dẫn xuất từ index, không quét manifest.

Khi thêm agent hoặc module, bổ sung descriptor vào CATALOG/index.json. Không cần thêm danh sách agent trong Master hay sửa từng file registry.

### Nhiều Master và Core

createOpenMindMasterNetwork() dựng một Master chính cùng số lượng Master chuyên trách bất kỳ. Council định tuyến theo keyword, còn mỗi Master lọc capability động từ registry. Nếu specialist không có capability phù hợp, council quay về Master chính. Có thể đăng ký thêm Master khi runtime hoạt động.

OpenMindCore có thể tạo Core con bằng createChildCore(). Core con kế thừa service dùng chung từ Core cha nhưng cho phép override cục bộ; mỗi request vẫn có RunContext riêng. master_profiles.core_id liên kết Master chuyên trách với Core con tương ứng.

Master routing không tự cấp quyền. Mọi kế hoạch vẫn cần verifier, authorization, policy và HostAgent trước khi thực thi.

### OpenMind OM-0

OM-0 là byte-level decoder Transformer được viết độc lập và chia theo trách nhiệm: `om0_model.py` chứa tokenizer UTF-8, cấu hình và kiến trúc Transformer; `om0_training.py` xử lý corpus, kiểm tra provenance, huấn luyện AdamW từ random initialization và checkpoint; `om0_server.py` cung cấp API tương thích OpenAI chỉ bind loopback. `openmind_lm.py` giữ CLI train/generate/serve và lớp import tương thích ngược. Các lệnh hiện có không đổi.

Không dùng pretrained weights, tokenizer ngoài hoặc code model upstream. PyTorch được dùng như thư viện tensor/autograd; nó không cung cấp trọng số model đã huấn luyện. Tokenizer byte đơn giản nhưng kém hiệu quả hơn tokenizer subword; OM-0 là baseline nghiên cứu, chưa phải model production.

Cài PyTorch và huấn luyện trên văn bản do bạn sở hữu hoặc có quyền dùng:

~~~bash
python -m pip install torch
python library/foundation_models/openmind_lm.py train --data ./my-owned-corpus --output ./artifacts/openmind-om0.pt --steps 1000
~~~

Sinh văn bản:

~~~bash
python library/foundation_models/openmind_lm.py generate --checkpoint ./artifacts/openmind-om0.pt --prompt "Xin chào"
~~~

Khởi chạy API local, sau đó chọn endpoint OM-0 từ terminal thứ hai:

~~~bash
python library/foundation_models/openmind_lm.py serve --checkpoint ./artifacts/openmind-om0.pt
OPENMIND_MODEL=openmind-om0 OPENMIND_BASE_URL=http://127.0.0.1:8765/v1 npm --prefix library run ai:chat
~~~

API chỉ bind 127.0.0.1, không phải dịch vụ production hoặc endpoint cho mạng công cộng.

Chưa có corpus do người dùng cung cấp, checkpoint chưa được huấn luyện và inference bằng checkpoint thật chưa được chạy trên máy triển khai. CI kiểm tra tokenizer; test forward/backward chỉ chạy khi môi trường có PyTorch. Không coi mã training là bằng chứng model đã học được ngôn ngữ.


## 8. Teacher models và huấn luyện dữ liệu tổng hợp có kiểm soát

OM-0 vẫn khởi tạo ngẫu nhiên và giữ tokenizer/kiến trúc riêng. Để có dữ liệu hướng dẫn ban đầu, OpenMind sử dụng **local open-weight teachers** chạy qua Ollama. Teacher chỉ sinh câu trả lời mẫu; không chuyển trọng số, tokenizer hoặc mã nguồn mô hình teacher vào OM-0.

### Teacher đã đăng ký trong CATALOG/index.json

| Teacher | Tag Ollama | Kích thước | Giấy phép trọng số |
|---|---|---:|---|
| [Qwen3-0.6B](https://huggingface.co/Qwen/Qwen3-0.6B) | qwen3:0.6b | 0.6B | Apache-2.0 |
| DeepSeek-R1-Distill-Qwen-1.5B | deepseek-r1:1.5b | 1.5B | MIT, giữ thông báo Qwen2.5 base |
| Qwen2.5-1.5B | qwen2.5:1.5b | 1.54B | Apache-2.0 |
| Phi-4-mini-instruct | phi4-mini | 3.8B | MIT |
| SmolLM2-1.7B-Instruct | smollm2:1.7b | 1.71B | Apache-2.0 |

Nguồn giấy phép và model card được lưu trong CATALOG/index.json. DeepSeek-R1 công bố giấy phép MIT và nêu rõ hỗ trợ distillation; Qwen2.5-1.5B công bố Apache-2.0; Phi-4-mini-instruct công bố MIT. Giấy phép trọng số không phải bảo đảm rằng mọi câu trả lời sinh ra đều không chứa nội dung bên thứ ba; dữ liệu vẫn cần được kiểm tra trước khi sử dụng.

### Nguồn không được dùng làm teacher cho OM-0

Không lấy đầu ra ChatGPT/OpenAI, Gemini API hoặc Claude làm nhãn huấn luyện cho một chatbot tổng quát cạnh tranh. Chính sách OpenAI cấm dùng đầu ra để tạo dữ liệu, tác vụ, đánh giá hoặc huấn luyện mô hình thay thế; điều khoản Gemini API cấm phát triển mô hình cạnh tranh; Anthropic không cho dùng đầu ra Claude để huấn luyện mô hình sinh tổng quát cạnh tranh nếu không có chấp thuận bằng văn bản. Thay vào đó, dùng bản trọng số mở có giấy phép được ghi rõ trong catalog hoặc dữ liệu do bạn sở hữu/có quyền sử dụng.

### Tải teacher weights về máy cá nhân

Cài và khởi chạy Ollama trước, sau đó tải các teacher cần dùng. Bắt đầu với Qwen3-0.6B để kiểm tra quy trình; model card chính thức nêu hỗ trợ hơn 100 ngôn ngữ và giấy phép Apache-2.0. Bản Ollama `qwen3:0.6b` được niêm yết khoảng 523 MB; dung lượng này là kích thước tải, không phải mức RAM/VRAM đảm bảo.

~~~bash
ollama pull qwen3:0.6b
ollama pull deepseek-r1:1.5b
ollama pull qwen2.5:1.5b
ollama pull phi4-mini
ollama pull smollm2:1.7b
~~~

Có thể bắt đầu với hai model 1.5B để giảm yêu cầu bộ nhớ; Phi-4-mini và SmolLM2 là lựa chọn bổ sung. SmolLM2 được model card mô tả là thiên về tiếng Anh, nên cần kiểm tra kỹ đầu ra tiếng Việt. Model weights chỉ nằm trong kho của Ollama trên máy local, không commit lên Git.

### Sinh tập dữ liệu teacher

OpenMind có 16 prompt mẫu tự viết trong teacher_prompts.jsonl. Có thể bắt đầu bằng Qwen3 và DeepSeek-R1-Distill để so sánh chất lượng trước khi tải thêm teacher:

~~~bash
python library/foundation_models/teacher_data_pipeline.py generate --models qwen3-0.6b,deepseek-r1-distill-qwen-1.5b --output ./training-data/om0-teacher.jsonl
~~~

Mặc định endpoint chỉ được phép là loopback 127.0.0.1, localhost hoặc ::1; pipeline không gửi dữ liệu đến API cloud. Mỗi bản ghi lưu teacher, tag, giấy phép, model card, prompt và cấu hình sinh. Mẫu mới luôn ở trạng thái pending.

### Duyệt dữ liệu trước khi huấn luyện

Xem số lượng, teacher và ID mẫu đang chờ:

~~~bash
python library/foundation_models/teacher_data_pipeline.py summary --input ./training-data/om0-teacher.jsonl
~~~

Đọc từng câu trả lời, loại nội dung sai, thiếu căn cứ, trùng lặp hoặc có dấu hiệu sao chép. Chỉ duyệt các ID đã kiểm tra:

~~~bash
python library/foundation_models/teacher_data_pipeline.py review --input ./training-data/om0-teacher.jsonl --ids ID_MAU_1,ID_MAU_2 --decision approved --reviewed-by local-reviewer
~~~

Có thể dùng decision rejected để loại mẫu. OM-0 bỏ qua mẫu pending và rejected; bộ đọc JSONL xác minh teacher và giấy phép khớp với catalog, đồng thời yêu cầu reviewed_by.

### Huấn luyện OM-0 từ khởi tạo ngẫu nhiên

~~~bash
python library/foundation_models/openmind_lm.py train --data ./training-data/om0-teacher.jsonl --output ./artifacts/openmind-om0.pt --steps 1000
~~~

Khi đã có checkpoint và muốn học tiếp trên cùng corpus, dùng `--resume`. Checkpoint mới lưu cả trạng thái AdamW để việc tiếp tục giữ lại optimizer state:

~~~bash
python library/foundation_models/openmind_lm.py train --data ./training-data/om0-teacher.jsonl --resume ./artifacts/openmind-om0.pt --output ./artifacts/openmind-om0.pt --steps 500
~~~

Lệnh `--steps 500` là **500 bước bổ sung**, không phải tổng số bước. Khi resume, OM-0 giữ kiến trúc và sequence length từ checkpoint. Checkpoint cũ không có optimizer state vẫn tiếp tục được từ trọng số, nhưng AdamW sẽ khởi tạo state mới.

Đây là **response distillation/SFT dạng văn bản**, không phải logit distillation. OM-0 học dự đoán token từ hội thoại đã duyệt; nó không nhận trọng số hoặc tokenizer của teacher. Qwen3 có tokenizer và kiến trúc riêng (28 lớp, hidden size 1024); OM-0 hiện dùng tokenizer byte và kiến trúc nhỏ riêng, nên không thể nạp trực tiếp trọng số Qwen3 vào OM-0.

16 prompt mẫu chỉ là bài kiểm tra luồng dữ liệu, không đủ để tạo mô hình tổng quát có chất lượng tốt. Cần mở rộng tập nhiệm vụ, dữ liệu nền hợp pháp, nhiều mẫu được kiểm duyệt, tập validation độc lập và đánh giá factuality trước khi tăng quy mô huấn luyện. Không đưa teacher output chưa kiểm tra vào tập train.

### Dữ liệu và checkpoint nằm ngoài Git

Các đường dẫn cục bộ training-data/ và artifacts/, cùng tệp trọng số .pt, .safetensors và .gguf được ignore. Không commit teacher weights, dữ liệu sinh hoặc checkpoint vào repository.


## Generative Runtime hợp nhất

Điểm vào thống nhất mới là [OpenMind Generative Unification](OPENMIND_GENERATIVE_UNIFICATION.md), với module library/agent_systems/generative_runtime/. Runtime nối provider, Master Council, AgentRegistry, bot blueprints và metadata catalogs; không thực thi source-only references và không đánh dấu platform/proxy chưa triển khai là tích hợp thật.

## Authenticated media assets and voice output

The hardened HTTP adapter supports authenticated raw uploads at POST /v1/assets?mediaType=image|audio|document, authenticated asset retrieval at GET /v1/assets/{assetId}, and request dispatch at POST /v1/requests. Asset IDs must be canonical UUIDs. Retrieval passes the host-authenticated principal to hostAdapter.getAsset(); the host store must enforce both tenant and owner scope. The adapter validates the returned media type, content type, size and SHA-256 before streaming bytes with private/no-store and nosniff headers.

The built-in PostgresMediaAssetStore implements getAsset() using the same tenant/owner scope as resolveAsset(). Custom stores must implement storeAsset() and getAsset() against the same access-control boundary. Never implement getAsset() as a global lookup by asset ID alone.

For the web voice path, the browser uploads a recording, the runtime processes the asset through MediaCapabilityRouter, and an audio output request invokes the registered synthesize-audio adapter. The generated audio asset is returned as an asset_ref and played through the authenticated GET route. LocalSpeechAdapter can register Whisper.cpp and Piper; the host must install models, enable media, and explicitly enable local speech.

Credentialed CORS is opt-in through exact OPENMIND_ALLOWED_ORIGINS values. Wildcard origins are rejected. Same-origin requests continue to work without a CORS allowlist; cross-origin browser clients require a configured exact origin. CORS is not authentication: every request still requires host authentication and tenant/owner authorization.
