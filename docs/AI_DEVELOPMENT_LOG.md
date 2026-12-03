> **Historical development log — not an operational setup guide.** Entries below describe experiments and designs that may have been superseded. Current OpenMind uses one local OM-0 model only. Do not follow legacy Ollama, OpenAI-compatible HTTP, Claude/Gemini, speech, image or video setup examples as current architecture; see [Single Intelligence Architecture](SINGLE_INTELLIGENCE_ARCHITECTURE.md).

## 2026-11-30 — Tách Candidate Generator theo nhóm quan hệ

- Tách candidate generator thành shared taxonomy/helpers, component-pair builder, bot/agent relation builder và platform/proxy relation builder.
- Giữ nguyên API `generateCollisionCandidates()`, `loadCollisionCandidates()`, CLI JSON và schema đầu ra; file facade chỉ còn nhiệm vụ kiểm tra đầu vào, kết hợp kết quả và tổng hợp số liệu.
- Không thay đổi quy tắc phân loại candidate, trạng thái blocked, evidence class hoặc trạng thái reference-only.

---

## 2026-11-30 — Tách ModelProviderRouter và nâng kiến trúc OM-0

- Tách ModelProviderRouter thành các module riêng: router, OpenAI-compatible provider, GenerativeAI, GenerativeConversation, runtime, CLI và shared utilities. Giữ index.js làm entrypoint tương thích ngược để không đổi import công khai, manifest hoặc lệnh npm.
- Nâng OM-0 để hỗ trợ RoPE và grouped-query attention (GQA), đồng thời giữ chế độ learned positional embedding và cấu hình MHA cũ nhằm tiếp tục đọc checkpoint v1.
- CLI huấn luyện mới mặc định dùng RoPE, 4 query heads và 2 key/value heads; checkpoint ghi lại cấu hình kiến trúc để lần resume dùng đúng cấu hình gốc.
- Đối chiếu GPT-2, SmolLM2-135M, Qwen2.5-0.5B, NlpHUST/gpt2-vietnamese và TinyStories-1M. Chỉ kế thừa ý tưởng RoPE/GQA bằng mã native; không nhập trọng số hoặc tokenizer không tương thích.
- Không tìm thấy checkpoint OM-0 hoặc corpus huấn luyện đã duyệt trong cây main. Không tuyên bố đã chạy huấn luyện; cần corpus được cấp quyền và máy có PyTorch để thực hiện training thật.

---

## 2026-11-30 — Tổ chức lại OM-0 và Prompt Linter

- Tách OM-0 thành `om0_model.py` (tokenizer/kiến trúc), `om0_training.py` (corpus/huấn luyện/checkpoint) và `om0_server.py` (API loopback). `openmind_lm.py` tiếp tục là entrypoint CLI và giữ các import công khai cũ.
- Tách rubric tĩnh của Prompt Linter sang `criteria_catalog.py`; `rules_v38.py` tiếp tục xuất các hằng số và hàm phân loại/kiểm định như trước.
- Không di chuyển HTML/CSS, không xóa bản upstream trong `sources/`, không gộp các lớp điều phối hoặc bộ nhớ có trách nhiệm khác nhau.
- Cập nhật inventory và file-architecture map cùng các shard; giữ nguyên 64 submodule pointers.
## 2026-11-30 — CLI vận hành AI tạo sinh OpenMind

- Bổ sung lệnh Node.js `ai:status`, `ai:chat`, `ai:ask`, `ai:plan` trong module ModelProviderRouter hiện có.
- CLI mặc định kết nối Ollama tại `http://127.0.0.1:11434/v1`, model `qwen2.5:3b`; host thay đổi qua biến môi trường.
- `createOpenMindRuntime()` khởi tạo Master, Core, GenerativeAI và GenerativeConversation dùng chung provider. Lệnh plan chỉ tạo DAG nháp đã kiểm tra theo capability index.
- Sửa phân loại response không có text thành `MODEL_PROVIDER_INVALID_RESPONSE`; thêm test CLI, hội thoại và model-generated plan.
- Model weights phải tải bằng Ollama trên máy host; không commit weights/credential. CI giả lập không chứng minh inference thật.
- Không sửa giao diện website.

---

## 2026-11-30 — Hoàn thiện runtime tạo sinh cục bộ và hội thoại nhiều lượt

### I. Provider inference thực tế
- Bổ sung createOpenAICompatibleProvider() vào ModelProviderRouter: gửi HTTP POST tới /chat/completions, hỗ trợ endpoint tương thích OpenAI như Ollama local, model pin, structured JSON mode, giới hạn timeout và AbortSignal.
- API key chỉ được host inject; mặc định không có key cho local server. URL HTTP chỉ được chấp nhận với loopback; endpoint remote phải dùng HTTPS. Không log request body, token hoặc credential, không retry và không tự failover.
- Provider dùng fetch của host/Node.js; không thêm dependency npm hoặc copy source upstream vào runtime.

### II. AI tạo sinh và hội thoại
- GenerativeAI chuẩn hóa text, model metadata, usage và lỗi provider.
- Bổ sung GenerativeConversation: giữ lịch sử user/assistant trong RAM, giới hạn số message, độ dài message và số session; tuần tự hóa lượt trong cùng session; có API đọc/xóa history. Không lưu hidden reasoning và không tự persist hội thoại ra file.
- Factory createOpenMindMaster() nhận openAICompatible, dựng provider/router và đăng ký generativeAI, generativeConversation vào shared Core. Planner dùng cùng router/model cho operation generate-plan.
- Planner parse text do provider trả về, kiểm tra JSON, intent, capability/agent sở hữu, dependency, DAG, số bước và cờ phê duyệt trước khi trả draft.

### III. Khởi chạy tham chiếu
- Host local có thể cung cấp baseURL http://127.0.0.1:11434/v1, model gpt-oss:20b và gọi createOpenMindMaster({openAICompatible:{...}}). Ollama cần được cài và model phải được tải ở ngoài repository trước khi dùng.
- Không tải model weights vào Git, không expose endpoint local ra Internet và không để credential trong frontend. Chọn model phù hợp phần cứng; dung lượng model trên trang tải không phải cam kết RAM tối thiểu.

### IV. Kiểm thử và phạm vi
- Bổ sung test HTTP request/response, structured-output mode, auth injection, URL HTTPS, malformed output, conversation isolation/bounds/serialization, factory bootstrap và Master → model plan → approval → HostAgent → agent dispatch.
- Test provider HTTP dùng fetch giả lập; chứng minh contract và luồng tích hợp, không phải inference model thật trên máy thật.
- Chưa thể xác nhận host đã cài Ollama, tải model hoặc hoàn tất inference thật. Không nâng trạng thái thành production chỉ từ test tích hợp.

---

## 2026-11-30 — Nối runtime tạo sinh với Master, Core và Planner

### I. Luồng tạo sinh mới
- Mở rộng `TransformersJSPipelineAdapter` bằng `asProvider()`, chuyển pipeline text-generation do host khởi tạo thành adapter tương thích `ModelProviderRouter`.
- Adapter phục vụ hai operation được định danh rõ: `generate-text` và `generate-plan`; đầu vào có prompt/messages hoặc payload + output schema. Đầu ra được chuẩn hóa về văn bản để `GenerativeAI` hoặc `GenerativePlanCreator` xử lý.
- Thêm facade `GenerativeAI` ở provider-router để các agent sử dụng cùng một router, model và capability qua dịch vụ Core `generativeAI`.
- `createOpenMindMaster()` hiện có thể tự dựng Planner từ provider đã inject hoặc từ dịch vụ `modelProviderRouter` trong Core; không cần người gọi tự lắp từng lớp.
- Planner có thể khóa vào model cụ thể; capability vẫn lấy từ `AgentRegistry.listCapabilities()` đang được nạp từ catalog index.

### II. Cách cấu hình runtime
- Host phải cung cấp `pipelineFactory`, task text-generation, model ID được phê duyệt và generation options; sau đó chuyển adapter qua `adapter.asProvider()` và truyền danh sách provider vào `createOpenMindMaster({ providers, model })`.
- Cũng có thể tạo router riêng rồi đăng ký qua `core.registerService("modelProviderRouter", router)`; factory sẽ tái sử dụng router này.
- Không tự cài `@huggingface/transformers`, tải model weights, mở network, đọc credential hay cấu hình endpoint. Component Transformers.js vẫn là optional runtime và manifest vẫn disabled.

### III. Giới hạn xác minh
- Bổ sung test tích hợp bằng pipeline/provider giả lập để kiểm tra hợp đồng adapter → router → planner và factory → Core → GenerativeAI/Planner.
- Các test này xác minh luồng kỹ thuật, **không phải** kết quả inference từ model thật. Repository chưa có model/provider runtime được host cấu hình; không tuyên bố AI đã sẵn sàng chạy độc lập hay production.
- Master vẫn giữ cổng duyệt kế hoạch, HostAgent giữ authorization/policy/approval và WorkflowGraphEngine giữ thực thi DAG. Không thay đổi giao diện HTML/CSS/JavaScript hoặc danh sách agent hard-code.

---

## 2026-11-30 — OpenMind Master, shared Core và generative planning

### I. Kiến trúc điều phối

- Mở rộng `AgentPipelineOrchestrator` bằng lớp `OpenMindMaster`; factory `createOpenMindMaster()` gắn với `AgentRegistry` đang nạp từ catalog.
- Luồng: request → Master → GenerativePlanCreator → xác thực capability/index và DAG → plan approval → HostAgent → authorization/policy/approval → WorkflowGraphEngine → agent tương ứng.
- Master không chứa danh sách agent hard-code, không import từng agent và không cần file đăng ký agent riêng.

### II. Core dùng chung

- Bổ sung `OpenMindCore` và singleton `openMindCore` trong `library/core_systems/component_registry.js`, tái sử dụng ComponentRegistry.
- Core cung cấp component lookup/search, service container do host inject và `createRunContext()` tạo context theo request.
- `AgentRegistry.dispatch()` tự truyền `core` và `coreContext` vào agent. Agent dùng `coreContext.services`, `coreContext.registry` và `coreContext.shared`; map `shared` được tạo riêng cho từng lượt xử lý.
- Core không tự tạo model runtime, API credential, network transport hay quyền thực thi.

### III. Discovery chỉ qua index

- `ComponentRegistry.loadFromCatalog()` đọc `CATALOG/index.json`, theo liên kết `discovered_components`, đọc lại manifest và xác minh id/type/enabled/entrypoint trước khi import.
- `AgentRegistry.load()` mặc định dùng catalog; danh sách agent được dựng động từ component có type `agent`, không khai báo lại trong Master hoặc planner.
- Đường dẫn catalog/manifest/entrypoint bị giới hạn trong repository root; dữ liệu index lệch manifest được ghi lỗi thay vì âm thầm chấp nhận.
- Khi thêm agent: thêm implementation và component manifest theo contract hiện hữu, sau đó chạy `npm --prefix library run catalog:build`. Không sửa Master, AgentRegistry, danh sách capability hay route thủ công.

### IV. Generative Plan Creator

- Bổ sung `GenerativePlanCreator` trong planner hiện có; nhận capability list động và gọi hàm sinh hoặc `ModelProviderRouter` được host inject.
- Kết quả là DAG JSON gồm intent, step ID, capability, agentKey, dependency và cờ approval. Planner kiểm tra capability có trong index, agent sở hữu capability, step trùng, dependency thiếu, chu trình và giới hạn bước.
- Planner chỉ tạo trạng thái `planned_not_started`, không thực thi agent/tool, không tự thêm capability ngoài index.
- Khi chưa cấu hình generator/provider, planner trả `PLAN_GENERATOR_UNAVAILABLE` hoặc `PLAN_PROVIDER_UNAVAILABLE`; không giả lập việc đã có AI tạo sinh.

### V. Ranh giới thực thi

- Mọi kế hoạch sinh tự động cần verifier tin cậy duyệt trước khi đưa vào HostAgent; mặc định là từ chối.
- Mỗi capability phải có policy `read` hoặc `write` và authorization rõ ràng. Thiếu policy/authorization thì HostAgent chặn; write và step yêu cầu approval vẫn cần verifier riêng.
- WorkflowGraphEngine vẫn thực thi DAG; Master không bỏ qua các cổng kiểm soát hiện có.
- Đây là kiến trúc điều phối cục bộ, trung lập provider. Repository chưa có provider tạo kế hoạch được cấu hình sẵn; việc có planner class không đồng nghĩa mô hình đã hoạt động.

### VI. Phạm vi thay đổi

- Tái sử dụng file runtime và test hiện có; không tạo manifest mới cho Master hay agent.
- Chỉ sửa registry/core, planner, orchestrator/master, HostAgent, test tương ứng và nhật ký này.
- Không sửa HTML, CSS, JavaScript trình bày, pages, menu, điều hướng hoặc cấu trúc website; không sửa catalog sinh tự động.

### VII. Kiểm chứng

- Bổ sung test cho catalog-index loading, shared service/context isolation, validation capability và DAG, agent ambiguity, generator unavailable và plan approval.
- Chỉ kết luận kiểm thử toàn repository khi CI của commit mới hoàn tất.

---

## 2026-11-30 — Tổng hợp trao đổi, rà soát repository và cập nhật trạng thái

### I. Quyết định và nguyên tắc đã thống nhất trong trao đổi

- OpenMind tiếp tục được phát triển theo hướng repository nghiên cứu + thư viện component nội bộ; phải phân biệt rõ mã đã triển khai, nền tảng thử nghiệm, blueprint, đề xuất và nguồn tham khảo.
- Trước mỗi đợt chỉnh sửa phải kiểm tra trạng thái repository hiện tại, file hiện có và quan hệ phụ thuộc; ưu tiên phát triển trong component, manifest, test và tài liệu hiện hữu thay vì tạo thêm bản sao.
- Mặc định chỉ sửa phần bên trong đã được yêu cầu phát triển. Không tự ý chỉnh `index.html`, `css/openmind.css`, `js/main.js` hoặc các file trình bày/điều hướng bên ngoài khi người dùng chưa yêu cầu rõ ràng. Không tạo vòng sửa giao diện sau mỗi lần cập nhật component.
- Website vẫn là lớp giới thiệu tĩnh với hai không gian Trang chủ và Chức năng theo tài liệu README; nhật ký lần này chỉ cập nhật tài liệu, không chỉnh HTML/CSS/JavaScript giao diện.
- Giữ nguyên ranh giới an toàn: nguồn trong `sources/` là tài liệu tham khảo; catalog, blueprint và giả thuyết không tự động trở thành runtime; không tự chạy upstream, gọi model/provider thật, bật proxy hay thực hiện external write.

### II. Kết quả kiểm tra trạng thái repository tại HEAD

- Repository: `thandanh83-sys/OpenMind`; nhánh mặc định: `main`; trạng thái: public, không archived; tài khoản kết nối có quyền push.
- HEAD được kiểm tra: `cc534ac1a1f3c4db9af1405becec89ecf220a580` — `Align collision test with declared dependencies`.
- Git tree trả về đầy đủ, `truncated = false`: **1.146 mục**, gồm **787 file blob** và **64 submodule gitlink**. Danh mục file trong `docs/OPENMIND_FILE_INVENTORY.md` có cùng số lượng file ở lần đối chiếu này.
- Phân bố file theo inventory: `library/` 267; `sources/` 351; `docs/` 47; `CATALOG/` 22; `assets/` 32; `configs/` 11; phần còn lại thuộc scripts, schemas, experiments, pages, tools và cấu hình gốc.
- Các tài liệu tổng hợp đã được đối chiếu gồm README, mục lục docs, AI Development Log, OpenMind Overview, Repository Audit, File Architecture, File Inventory, Implementation Roadmap, Self-Development Master Plan, MVP Baseline, Import Status và Capability Fusion Lab.
- Inventory kiến trúc mô tả 787 đường dẫn file của repository cha; các file bên trong 64 submodule thuộc repository riêng, không nằm trong danh sách file blob của repository cha.

### III. Trạng thái năng lực đã đối chiếu

- Catalog hiện ghi **65 component manifests, 64 enabled**, **5 agent manifests** và **9 bot blueprint**. Blueprint chưa đồng nghĩa bot runtime đang hoạt động.
- Nhóm machine learning có **7 module**, trong đó có component chính thức `probability-averaging-ensemble`.
- Hệ sinh thái nguồn AI được tài liệu hóa là **48 pinned submodules + 17 metadata-only references**; các nguồn này vẫn là reference, không tự động được cài dependency hay thực thi. Tổng số submodule gitlink của repository còn bao gồm 16 nguồn/nền tảng ngoài nhóm AI.
- Capability Fusion Lab hiện có **54 giả thuyết**. Bộ sinh phân loại riêng 1.833 giả thuyết cần đánh giá, 5.465 quan hệ tham chiếu platform/proxy, 95 quan hệ đã nằm trong blueprint và 9 quan hệ bị chặn do component tắt; tổng 7.402 bản ghi không phải 7.402 tổ hợp có thể chạy.
- Trạng thái matrix được tài liệu hóa: 38 giả thuyết đủ điều kiện review, 15 còn bị giới hạn bởi adapter/source và 1 bị chặn bởi component disabled. `READY_FOR_REVIEW` chỉ là đủ điều kiện xem xét tĩnh, không phải xác nhận vận hành.

### IV. Hai cập nhật kỹ thuật cần ghi vào lịch sử

**1. Probability Averaging Ensemble**

- Đã được chuyển từ thử nghiệm trong Capability Fusion Lab thành component chính thức tại `library/machine_learning/probability_averaging_ensemble/`; đường dẫn `experiments/capability-fusion-lab/native-ensemble.mjs` chỉ còn là compatibility entrypoint.
- Cấu hình được benchmark trên 40 bộ holdout synthetic xác định, tổng cộng 3.600 dự đoán: ensemble đúng 3.225; KNN đúng 3.213; Decision Tree đúng 3.176.
- Chênh lệch so với baseline tốt nhất là 12/3.600, tương đương khoảng **0,33 điểm phần trăm**. Kết quả chỉ phản ánh bộ synthetic và cấu hình thử nghiệm; chưa chứng minh ưu thế trên dữ liệu production hoặc domain khác, cũng không phải bằng chứng calibration xác suất.

**2. Extractive Grounded QA cục bộ**

- `LocalKnowledgeAgent` được mở rộng lên phiên bản manifest 1.1.0 với capability `answer-extractive-grounded-qa`, triển khai qua `answerExtractive()`.
- Primitive kết hợp lexical retrieval trên tài liệu do caller cung cấp, document chunking, kiểm SHA-256 nội dung, căn chỉnh source span chính xác, kiểm tra trích dẫn nguyên văn và chuẩn hóa response; truy vấn có độ phủ từ khóa thấp sẽ bị từ chối/abstain.
- Đây là đường trích xuất xác định, không gọi LLM. SHA-256 chỉ kiểm tra nội dung đầu vào có khớp hash được caller cung cấp; source span chứng minh vị trí văn bản, không chứng minh ngữ nghĩa hay entailment.
- Chưa có CLI end-to-end, corpus snapshot có phiên bản và nguồn được pin/xác minh, `grounded-qa.v1` playbook, HostAgent capability binding hay semantic fact-checker. Không mô tả chức năng này như một hệ thống RAG/QA production hoàn chỉnh.

### V. Kiểm tra CI tại HEAD

- Workflow mới nhất cho HEAD `cc534ac1a1f3c4db9af1405becec89ecf220a580`: run **46360940414**, kết thúc `success`, **7/7 jobs thành công**.
- Các job đã qua: `javascript`, `python`, `proxy-catalog`, `gdscript-catalog`, `integrated-ecosystem`, `platform-registry`, `expanded-capabilities`.
- Trong job JavaScript, các bước kiểm tra HTML/CSS GitHub Pages, JavaScript và Python bridge, agent subsystem, Capability Fusion Lab, catalog sinh tự động, file architecture map và cấu hình đều thành công.
- Chuỗi commit gần nhất đã thêm nền tảng extractive QA, sửa cú pháp object của phần QA và điều chỉnh kỳ vọng test collision theo dependency khai báo thực tế (từ 23 lên 25 dependency trực tiếp). CI tại HEAD đã xác nhận trạng thái cuối cùng sau các sửa đổi này.

### VI. Các điểm cần đồng bộ hoặc tiếp tục rà soát

- `docs/OPENMIND_OVERVIEW.md`: bảng thống kê ghi 7 machine-learning modules và có Probability Averaging Ensemble, nhưng danh sách module ở phần phân lớp `machine_learning` vẫn liệt kê 6 tên và bỏ sót ensemble. Đã ghi nhận; chưa sửa file này trong đợt cập nhật nhật ký.
- `docs/OPENMIND_FILE_INVENTORY.md` đang ghi snapshot commit `8c4c380db0de270c5abf8c2bcf6c9d99a3823f30`; số lượng đường dẫn được đối chiếu vẫn khớp HEAD hiện tại, nhưng mốc snapshot không phải HEAD mới nhất.
- Self-Development Master Plan đánh dấu 30 đường dẫn `library/` chưa ghép được vai trò trong file-level architecture map và yêu cầu đọc nội dung trước khi gán trách nhiệm. Không tự suy ra vai trò từ tên file.
- Grounded QA cần được phát triển theo thứ tự: corpus snapshot/version + provenance; contract response/error; facade/CLI cục bộ; playbook và host-owned policy binding; bộ test chất lượng truy xuất/abstention. Chỉ nâng trạng thái khi có implementation và test tương ứng.
- Tiếp tục dùng CI và baseline định lượng làm cổng kiểm chứng; không nâng component/agent/source lên trạng thái production chỉ vì đã có manifest hoặc xuất hiện trong catalog.

### VII. Phạm vi và giới hạn của lần rà soát này

- Đã đọc toàn bộ cây Git không bị truncate, rà soát các tài liệu tổng hợp chủ chốt, đối chiếu kết quả tìm kiếm code liên quan đến ensemble/grounded QA, kiểm tra chuỗi commit gần nhất và kết quả workflow CI trên HEAD.
- Đây là rà soát cấu trúc + tài liệu + các thay đổi gần nhất, **không phải audit line-by-line toàn bộ 787 file blob**, cũng không phải audit nội dung bên trong 64 submodule. Những phần chưa đọc trực tiếp không được xem là đã xác minh.
- Lần cập nhật này chỉ thay đổi `docs/AI_DEVELOPMENT_LOG.md`; không sửa HTML, CSS, JavaScript giao diện, component runtime, catalog, source submodule, cấu hình hay workflow.

---

## 2026-11-30 — Mở rộng nguồn OM1, RAG, coding và speech

### I. Nguồn được ghim
- Thêm BeeAI Framework, Ming, DeepCode, Fun-Audio-Chat, Chatterbox, python-agent-harness, akincenk/agent-harness, OM1, Vi-RAG, DeepRepo và GitPilot MCP.
- Cập nhật Ming và Chatterbox từ metadata-only sang pinned source sau khi xác minh được repository và license của mã nguồn.
- Tổng AI Ecosystem: 48 pinned submodules; 17 metadata-only; 65 dự án đã rà soát.

### II. Nguồn chỉ lưu metadata
- Anemoi và Hermes for OpenCode có repository công khai nhưng không tìm thấy LICENSE ở root; không tạo submodule.
- Các tuyên bố benchmark được ghi đúng phạm vi: Anemoi GAIA theo cấu hình trong paper; DeepCode PaperBench theo từng subset; không dùng như thứ hạng phổ quát.
- Vi-RAG được pin từ repository thực tế tìm thấy, nhưng ghi rõ README trỏ tới owner khác; chưa khẳng định đây là upstream canonical.

### III. Kiến trúc OM1 và ánh xạ OpenMind
- Thêm docs/OM1_ARCHITECTURE_REFERENCE.md mô tả modular runtime, plugin boundary, model-provider adapters, middleware robot và observability.
- Tách đề xuất Mode/Stage/Hook thành lifecycle design cho OpenMind; không khẳng định đây là API OM1 nếu chưa xác minh trong source.
- OM1 upstream đã archived ngày 2026-11-14; lưu làm tài liệu tham khảo MIT, không coi là dependency đang phát triển.

### IV. License, dữ liệu và phạm vi
- Mọi nguồn mới vẫn là RESEARCH_SOURCE_NOT_RUNTIME; không chạy mã nguồn và không tạo component trong library/.
- Không tải model weights/checkpoints, dataset, voice data; không cài dependencies hoặc cấu hình API credentials.
- Không thay đổi HTML, CSS, JavaScript presentation hoặc điều hướng website.

---



## 2026-11-30 — Chuyển từ sưu tầm sang tự tổng hợp và kiểm thử va chạm

- Giữ nguyên nguồn upstream hiện có; không thêm repository AI bên ngoài trong đợt này.
- Mở rộng Capability Fusion Lab từ 24 lên 31 tổ hợp, bao phủ platform request, proxy-profile review, provider contracts, document evidence, entity/graph retrieval, memory provenance và agent/workflow messaging.
- Bổ sung kiểm thử tích hợp cục bộ bằng fixture cho request identity + scope + safety, proxy policy read-only, provider + contract, document offsets + extraction merge và entity + graph + retrieval.
- Sửa kiểm tra lịch sử UnifiedMemory: từ chối self-supersede và event ID trùng lặp trong dữ liệu đã lưu; bổ sung regression tests để dữ liệu lỗi không được chấp nhận như lịch sử hợp lệ.
- CI phát hiện lỗi round-trip giữa KnowledgeGraph.toJSON() và LocalKnowledgeAgent.findRelated(): cạnh không có confidence được xuất thành null nhưng bị constructor từ chối. Sửa addEdge để coi null như trường chưa khai báo và thêm regression test round-trip.
- Các thử nghiệm vẫn không chạy proxy traffic, không gọi model provider thật, không thực thi upstream submodules và không tạo external side effects.
