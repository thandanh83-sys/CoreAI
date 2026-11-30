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

OM-0 là byte-level decoder Transformer được viết độc lập trong library/foundation_models/openmind_lm.py. Mã gồm tokenizer UTF-8 riêng, causal self-attention, RMSNorm, residual blocks, SwiGLU, vòng huấn luyện AdamW từ random initialization, lưu checkpoint, sinh autoregressive và API cục bộ tương thích OpenAI chat completions.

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
