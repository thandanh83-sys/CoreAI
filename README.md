<p align="center">
  <img src="assets/svg-library/brand-mark-light.svg" width="52" alt="OpenMind" />
</p>

# OpenMind

<p align="center"><em>Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></p>

<p align="center">
  <a href="https://thandanh83-sys.github.io/OpenMind/">Website</a> ·
  <a href="https://thandanh83-sys.github.io/OpenMind/assistant.html">AI Workspace</a> ·
  <a href="https://github.com/thandanh83-sys/OpenMind/actions">CI</a>
</p>

OpenMind được định hướng là **một AI duy nhất với một bộ não trung tâm**. Model OM-0 chịu trách nhiệm hiểu, suy luận, lập kế hoạch và tạo câu trả lời. Knowledge, memory, tính toán, tìm kiếm, kiểm tra và thực thi chỉ là capability/tool dùng chung; không phải các AI, bot hay mô hình độc lập.

> **Nguyên tắc:** chỉ mô tả năng lực là sẵn sàng khi implementation, dependency, quyền truy cập và kiểm thử tương ứng đã được xác minh.

## Native local-only runtime

OpenMind không phụ thuộc OpenAI, Gemini, Claude, Ollama, Hugging Face Inference hay
bất kỳ API suy luận AI bên ngoài nào. Runtime chuẩn dùng checkpoint OM-0 đã cài trên
máy và một worker JSON-lines riêng tư qua stdin/stdout; không tạo model HTTP server,
không đọc API key và không gửi hội thoại hoặc tệp ra ngoài.

Các adapter HTTP tương thích OpenAI, Anthropic, Hybrid MoE HTTP và model gateway đã
được vô hiệu hóa theo kiểu fail-closed. Chúng không phải đường dự phòng của runtime.
Sau khi checkpoint, tokenizer và tài nguyên local được cài đặt, OpenMind phải chạy
được khi ngắt Internet. Quy trình nghiệm thu nằm ở
[Local-only offline acceptance](docs/LOCAL_ONLY_OFFLINE_ACCEPTANCE.md).

## Bắt đầu

| Tài liệu | Mục đích |
|---|---|
| [Cấu trúc repository](REPOSITORY_STRUCTURE.md) | Quy ước thư mục và quyền sở hữu |\n| [Kiểm toán cấu trúc hiện tại](docs/CURRENT_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md) | Số liệu live-tree, ranh giới tích hợp và các bước tổ chức an toàn |
| [Tài liệu tổng hợp](docs/README.md) | Mục lục kiến trúc, vận hành, governance và nghiên cứu |
| [Single Intelligence Architecture](docs/SINGLE_INTELLIGENCE_ARCHITECTURE.md) | Một AI core, một model, nhiều capability dạng công cụ |
| [Unified Runtime HLD](docs/OPENMIND_UNIFIED_RUNTIME_HLD.md) | Luồng request, policy, audit và execution |
| [Self-Hosted Assistant Setup](docs/SELF_HOSTED_ASSISTANT_SETUP.md) | Cấu hình OM-0, memory và runtime văn bản |
| [Open LLM Training Ecosystem](docs/OPEN_TRAINING_ECOSYSTEM.md) | OLMo, LLM360, Nanotron, GPT-NeoX và phân biệt training artifacts/open weights |
| [Training asset acquisition](training-assets/README.md) | Manifest và script tải model snapshots, training sources, dataset tùy chọn |
| [Pinned training sources](sources/ai-ecosystem/training/README.md) | 12 upstream source repositories được ghim commit bằng Git submodule |
| [Training integration](docs/OPENMIND_TRAINING_INTEGRATION.md) | Tích hợp backend huấn luyện vào Foundation Models, adapters, agents và governance |
| [Deployment](deploy/README.md) | Docker Compose, native OM-0 worker, API và host extensions |
| [AI resource map](ai/README.md) | Registry Agent, Bot, Skill, Prompt, Expert và AI systems |

## Kiến trúc ở mức cao

```text
Web / CLI / Local API
          |
  One authenticated ingress
          |
     OPENMIND CORE
          |
  One shared context + memory
          |
   One OM-0 inference runtime
          |
   Single reasoning / planner
          |
   Deterministic capabilities
    |       |       |       |
 Knowledge Memory Compute Local I/O
          |
  Validation / policy / approval
          |
     One final response
```

Các agent/bot registry cũ được xem là metadata và capability handlers. Canonical runtime không khởi chạy Master Council, secondary AI, bot collaboration, model ensemble hoặc model fallback. Xem [Single Intelligence Architecture](docs/SINGLE_INTELLIGENCE_ARCHITECTURE.md).

Các thành phần nền tảng:

- **OM-0:** mô hình decoder-only byte-level duy nhất được phép dùng trong canonical runtime; hiện khởi tạo ngẫu nhiên và cần checkpoint đã huấn luyện, đánh giá.
- **ModelProviderRouter:** bị khóa vào đúng một provider native OM-0 qua stdio; không có provider AI thay thế hoặc fallback.
- **Phạm vi hiện tại:** chỉ xử lý văn bản. Âm thanh, hình ảnh và video đang **FROZEN**; không bật adapter, model hoặc pipeline cho các modality này.
- **UnifiedMemory:** fact ledger có provenance, scope và sự kiện retract/supersede. Local Assistant adapter hiện dùng lexical recall, không phải vector semantic search.
- **CapabilityRuntime:** thực thi các capability đã đăng ký theo DAG có giới hạn; không tự cấp quyền side effect.
- **Governance / HostAgent:** kiểm tra policy, approval và audit trước khi thực hiện hành động có tác động bên ngoài.

## Giao diện và API

- `index.html` là website giới thiệu tĩnh.
- `assistant.html` là AI Workspace.
- GitHub Pages chỉ phục vụ tài nguyên tĩnh. Chat thật cần Generative API backend được triển khai và cấu hình.
- API ingress sử dụng session/authentication và request contract; không tin identity do client tự khai báo.

## Huấn luyện và dữ liệu

OpenMind có mã nguồn OM-0 và training smoke-test pipeline riêng. OM-0 khởi tạo ngẫu nhiên, không phải checkpoint pretrained thương mại. Xem [hướng dẫn hệ sinh thái training mở](docs/OPEN_TRAINING_ECOSYSTEM.md) để khảo sát các dự án công bố training code, dữ liệu, checkpoint và logs.

Thư mục [training-assets](training-assets/README.md) cung cấp manifest cùng script tải có chọn lọc. Các mã nguồn huấn luyện cốt lõi hiện có thêm dưới dạng Git submodule được ghim commit tại [sources/ai-ecosystem/training](sources/ai-ecosystem/training/README.md):
- Model snapshots đã ghim revision trên Hugging Face.
- Training/data-preparation frameworks được clone từ repository chính thức; commit thực tế được ghi vào báo cáo.
- Dataset chỉ tải khi chỉ định tên repo rõ ràng.

Các file nhị phân tải về nằm trong `artifacts/open-training/` và được Git ignore. Không có weights/dataset nào được commit vào GitHub. Đây là tập lựa chọn đại diện, không phải toàn bộ lịch sử checkpoint của mọi tổ chức. Dataset lớn như FineWeb/Dolma/Amber/CrystalCoder phải được kiểm tra dung lượng và điều khoản trước khi tải. Llama cần người dùng tự có quyền truy cập và chấp thuận điều khoản của Meta.

Không coi “open weights” là đồng nghĩa với “mở toàn bộ quy trình huấn luyện”. Trước khi dùng bất kỳ corpus, tokenizer, checkpoint hay framework nào, phải xác minh license và provenance của từng thành phần. Các dự án bên ngoài chưa được tự động tích hợp vào runtime OpenMind.

## Chạy kiểm thử

Từ repository root:

```bash
npm --prefix library test
python -m py_compile tools/fetch_open_training_assets.py
```

Các kiểm thử chuyên biệt và kiểm tra Python được ghi trong README của từng miền. Kết quả test code không chứng minh model checkpoint, speech models, identity provider, host extensions hoặc deployment production đã được cài trên máy đích.

## Giới hạn readiness cần giữ rõ

| Thành phần | Trạng thái cần hiểu đúng |
|---|---|
| OM-0 | Có kiến trúc, training pipeline và native stdio worker local; chất lượng phụ thuộc corpus/checkpoint được huấn luyện và đánh giá |
| External model weights | Có manifest và downloader; cần tải về máy lưu trữ, chấp thuận license/gating và kiểm tra dung lượng |
| External training frameworks | Có script clone; chưa được nối vào runtime hoặc pipeline huấn luyện OM-0 |
| Datasets | Tải theo lựa chọn rõ ràng; license và nguồn dữ liệu thành phần cần được rà soát |
| Audio / image / video | **FROZEN** — chưa thuộc phạm vi triển khai hiện tại; mã thử nghiệm nếu có vẫn không hoạt động trong runtime chuẩn |
| Memory | Có UnifiedMemory; local assistant retrieval là lexical, không phải embedding search |
| Tool execution | Chỉ qua HostAgent, authorization, approval và audit của host |
| Website AI Workspace | Frontend tĩnh; cần backend để chat thực tế |

Không commit credentials, private datasets, model weights, voice assets hoặc memory data. Không mở model inference port; runtime native không cần port. Kiểm tra license và provenance của mọi model/binary trước khi sử dụng.

## Bản đồ thư mục

- [`agents/`](agents/README.md) — Agent và task bots.
- [`ai/`](ai/README.md) — chỉ mục tài nguyên AI.
- [`assets/`](assets/svg-library/README.md) — SVG và hiệu ứng giao diện.
- [`configs/`](configs/README.md) — profile cấu hình mẫu.
- [`deploy/`](deploy/README.md) — triển khai self-hosted.
- [`docs/`](docs/README.md) — tài liệu kỹ thuật.
- [`experiments/`](experiments/README.md) — thử nghiệm và benchmark.
- [`experts/`](experts/README.md) — domain expert registry.
- [`knowledge/`](knowledge/README.md) — tri thức đã tuyển chọn.
- [`library/`](library/README.md) — implementation components.
- [`playbooks/`](playbooks/README.md) — quy trình tác vụ.
- [`prompts/`](prompts/README.md) và [`skills/`](skills/README.md) — tài nguyên instruction/competency.
- [`tools/benchmarks/`](tools/benchmarks/README.md) — benchmark contracts.
- [`training-assets/`](training-assets/README.md) — manifest tải training artifacts.

Tài liệu README của mã nguồn upstream trong `sources/` được giữ nguyên để bảo toàn hướng dẫn và provenance của tác giả gốc.
