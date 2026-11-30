# OpenMind — Generative Runtime hợp nhất

**Ngày cập nhật:** 2026-11-30  
**Trạng thái:** Runtime tích hợp thử nghiệm; provider, bot và adapter vẫn phải được cấu hình riêng.

## Mục tiêu

OpenMind có nhiều lớp: model/provider, Master/Core, agent chuyên trách, bot blueprint, workflow, memory, knowledge retrieval, proxy catalog, platform catalog, metadata và các kho source tham khảo. Các lớp này không phải tất cả đều là model hoặc đều có thể thực thi.

generative-runtime là điểm vào chung kết nối các phần đã có thành một luồng tạo sinh có kiểm soát:

~~~text
Người dùng
   |
   v
OpenMindGenerativeRuntime
   |---- catalog search (read-only)
   |       |---- runtime component registry
   |       |---- native agent registry
   |       |---- 9 bot blueprints
   |       |---- proxy / platform / metadata catalogs
   |       |---- model / teacher / source references
   |
   |---- reply
   |       v
   |   GenerativeConversation
   |       v
   |   GenerativeAI -> ModelProviderRouter -> provider được cấu hình
   |
   |---- plan / run
           v
       OpenMind Master Council
           v
       GenerativePlanCreator
           v
       kiểm tra capability với AgentRegistry thật
           v
       phê duyệt + policy + HostAgent
~~~

Đây là tích hợp ở **runtime và hợp đồng dữ liệu**. Không ghép trực tiếp trọng số của các model khác kiến trúc vào OM-0, không nhét toàn bộ source code vào prompt và không coi một catalog entry là adapter đang chạy.

## Phạm vi đã đối chiếu

| Lớp | Nội dung có trong repository | Trạng thái đúng |
|---|---:|---|
| Runtime components | 66 component | 65 bật trong catalog, 1 bị tắt |
| Native agent registry | 5 agent | Registry động từ component manifest |
| Master / Core profiles | 5 / 5 | Hồ sơ định tuyến và cấu hình orchestration |
| Task bots | 9 bot | Blueprint; runtime chỉ báo phần composition đã được nạp |
| Proxy catalog | 200 loại, 7 nhóm | 31 có capability hỗ trợ, 144 đề xuất chưa triển khai, 6 hạn chế, 19 cần review hạ tầng đặc quyền |
| Platform catalog | 200 nền tảng, 8 nhóm | Danh mục tham chiếu, không phải 200 tích hợp đã cài |
| AI metadata | 200 trường, 14 namespace | Schema/catalog metadata |
| Expanded capabilities | 200 capability, 7 nhóm | Gap analysis; có mục chưa triển khai |
| Future agent roles | 200 vai trò, 5 nhóm | Đề xuất lộ trình, không phải agent đang chạy |
| Source references | 102 repository records | Provenance/source review; giấy phép phải kiểm tra theo từng nguồn |
| Git submodules | 64 gitlink | Parent repo chỉ lưu pin commit, không chứa toàn bộ file của các repo con |

CATALOG/index.json vẫn là nguồn chuẩn để nạp component. CATALOG/modules.json, sources/, CATALOG/platform-registry.json và CATALOG/proxy-types.json là dữ liệu tham chiếu hoặc phân tích, không được nâng cấp thành runtime chỉ vì chúng xuất hiện trong catalog.

## Runtime mới

Đường dẫn: library/agent_systems/generative_runtime/

Các API chính:

- createOpenMindGenerativeRuntime(options): nạp catalog, dùng ComponentRegistry/AgentRegistry hiện có và tạo Master Council nếu chưa được inject.
- getStatus(): báo provider/runtime đã được cấu hình hay chưa. Trường providerConnectivity là NOT_PROBED; hàm không giả vờ đã kiểm tra server.
- getCatalogSummary(): đếm component, agent, bot, platform, proxy, metadata, model và source records.
- search(query, options): tìm trong catalog theo ID, tên, từ khóa, capability và mô tả, gồm cả Master profiles và Core profiles.
- listBots(), getBotStatus(id), resolveBot(text): đối chiếu bot blueprint với component và capability agent đang được đăng ký thật.
- reply(...): sinh câu trả lời qua GenerativeConversation và provider đang cấu hình; thêm bot/catalog evidence ở dạng metadata read-only.
- plan(goal, options): yêu cầu Master Council tạo DAG; planner chỉ được chọn capability thuộc AgentRegistry thật.
- run(goal, options): chuyển yêu cầu vào Master/HostAgent; vẫn chịu kiểm tra principal, phê duyệt và policy hiện có.

Bot có thể được báo PARTIAL_RUNTIME_COMPOSITION khi một phần component/agent đã được nạp. Điều này không có nghĩa toàn bộ bot đã hoàn chỉnh hoặc có thể tự thực thi. Bot chưa có agent capability thật vẫn là BLUEPRINT_ONLY_NOT_RUNTIME.

## Cấu hình model tạo sinh

Runtime dùng ModelProviderRouter hiện có. Mặc định cấu hình local là:

- Base URL: http://127.0.0.1:11434/v1
- Model mặc định: qwen2.5:3b
- Biến môi trường: OPENMIND_MODEL, OPENMIND_BASE_URL, OPENMIND_API_KEY, OPENMIND_TIMEOUT_MS, OPENMIND_MAX_TOKENS

Với máy yếu, có thể chọn một model nhỏ hơn nếu model đó đã được cài trong Ollama, ví dụ:

~~~bat
ollama pull qwen3:0.6b
set OPENMIND_MODEL=qwen3:0.6b
set OPENMIND_BASE_URL=http://127.0.0.1:11434/v1
~~~

Đây chỉ là cấu hình provider. Runtime không tự tải model weights. Nếu server chưa chạy hoặc model chưa có, yêu cầu sinh văn bản sẽ trả trạng thái lỗi/unavailable, không tự giả lập kết quả.

Ví dụ gọi:

~~~js
import { createOpenMindGenerativeRuntime } from
  "./library/agent_systems/generative_runtime/index.js";

const openmind = await createOpenMindGenerativeRuntime();

console.log(openmind.getStatus());
console.log(openmind.getCatalogSummary());

const answer = await openmind.reply({
  sessionId: "local-session",
  message: "Giải thích định luật II Newton và nêu năng lực liên quan trong OpenMind.",
  botId: "study-tutor"
});

console.log(answer);
~~~

Có thể tra cứu catalog mà không gọi model:

~~~js
const matches = openmind.search("vector search proxy");
console.log(matches);
~~~

## Ranh giới thực thi và an toàn

1. Catalog platform/proxy chỉ cung cấp metadata và trạng thái; runtime này chưa tạo HTTP proxy, VPN, tunnel, API gateway hoặc adapter cho từng nền tảng.
2. Không tự import/chạy code trong sources/ hoặc nội dung bên trong 64 submodule.
3. Bot blueprint không tự có quyền. Chỉ capability đang có trong AgentRegistry mới được planner sử dụng.
4. plan() chỉ lập kế hoạch. run() vẫn đi qua Master/HostAgent và cần principal, phê duyệt đáng tin, authorization và capability policy. Mặc định thiếu verifier/authorization thì không cho thực thi.
5. Search trong runtime hiện là tìm kiếm metadata catalog, không phải web search và không phải RAG trên toàn bộ source documents.
6. OM-0 là mô hình byte-level nhỏ khởi tạo ngẫu nhiên. Checkpoint người dùng huấn luyện không nằm trong Git; không xem OM-0 hiện tại là model đủ mạnh để thay thế Qwen/GPT/Claude.
7. Các năng lực vision, video, audio, robotics, network proxy và platform-specific vẫn phải có adapter/model riêng, kèm license, test và review trước khi đánh dấu runtime.

## Kiểm thử

~~~bash
npm --prefix library test
npm --prefix library run catalog:build
node --test library/agent_systems/generative_runtime/tests/GenerativeRuntime.test.js
~~~

CI cũng kiểm tra tính đầy đủ của file architecture map. Khi thêm file mới, cần cập nhật đồng thời CATALOG/repository-file-inventory.json, CATALOG/file-architecture-map.json và shard tương ứng.

## Kết luận triển khai

Đã tạo một điểm vào tạo sinh chung để nối provider, Master Council, agent registry, bot blueprint và các catalog proxy/platform/meta/source. Phần thực thi vẫn chỉ dựa trên capability đã có thật; các mục đề xuất hoặc tham chiếu được giữ nguyên trạng thái. Những adapter còn thiếu cần được triển khai theo từng nhóm và có test riêng, thay vì tuyên bố đã kết hợp xong 200 proxy hoặc 200 platform.


## Input / Output đa ngôn ngữ

Input processing hiện cung cấp chuẩn hóa Unicode NFC, giữ nguyên dấu và ký tự của ngôn ngữ gốc, nhận biết một số hệ chữ viết và đưa ra language hint có mức tin cậy. Bộ nhận biết tích hợp là heuristic nhỏ, không phải bộ phân loại đủ 7.000 ngôn ngữ. Khi văn bản mơ hồ, kết quả là `und`; ứng dụng có thể truyền BCP-47 `languageHint` để chỉ định ngôn ngữ chính xác.

- Input contract: văn bản gốc, văn bản chuẩn hóa không phá dấu, token, language tag, script, confidence và nguồn nhận biết.
- Vietnamese legacy path: vẫn giữ mở rộng teencode và từ viết tắt tiếng Việt.
- Output contract: `answer`, `detail`, `source`, `meta`, `inputLanguage`, `outputLanguage` và thông tin nhận biết ngôn ngữ đầu ra.
- Runtime và OM-0 local server: mặc định yêu cầu trả lời theo ngôn ngữ của tin nhắn mới nhất; có thể truyền `outputLanguage` ở runtime hoặc `output_language` qua API server bằng BCP-47 như `en`, `vi`, `fr`, `ja`. Có thể truyền `input_language` làm gợi ý rõ ràng. Đây là yêu cầu cho provider, không phải cam kết model đã thành thạo ngôn ngữ đó.

Ví dụ chọn ngôn ngữ đầu vào và đầu ra độc lập trong Generative Runtime:

~~~js
const result = await openmind.reply({
  sessionId: "multilingual-session",
  message: "Bonjour, explique-moi la gravité.",
  inputLanguage: "fr",
  outputLanguage: "vi"
});

console.log(result.language.input);       // detected/declared input metadata
console.log(result.language.requestedOutput); // vi
console.log(result.output.answer);        // normalized response
console.log(result.output.outputLanguage); // detected/declared output tag
~~~

Trong `schemas/platform-request-envelope.schema.json`, `input.language` là gợi ý cho đầu vào, `input.parts[].language` có thể ghi đè theo từng phần, `output.language` là ngôn ngữ trả lời (BCP-47 hoặc `auto`), còn `output.locale` chỉ phục vụ định dạng hiển thị. Không đồng nhất locale giao diện với ngôn ngữ nội dung.

Khoảng 7.000 ngôn ngữ sống là quy mô tham khảo thường gặp, không phải số lượng ngôn ngữ OM-0 đã học. Muốn tuyên bố hỗ trợ một ngôn ngữ cần corpus hợp pháp, tokenizer/encoding phù hợp, dữ liệu huấn luyện đủ đại diện và benchmark riêng cho ngôn ngữ đó.
