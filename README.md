<p align="center">
  <img src="assets/svg-library/brand-mark-light.svg" width="52" alt="OpenMind" />
</p>

# OpenMind

<p align="center"><em>Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></p>

<p align="center">
  <a href="docs/AI_GENERATIVE_RUNTIME.md">Chạy AI cục bộ</a> ·
  <a href="https://github.com/thandanh83-sys/OpenMind/actions">CI / Kiểm thử</a>
</p>

OpenMind được định hướng là **một AI duy nhất với một bộ não trung tâm**. Tên gọi của bộ não là **Mộc**; mã định danh kỹ thuật `openmind-om0` (OM-0) được giữ để tương thích checkpoint và worker. Mộc chịu trách nhiệm hiểu, suy luận, lập kế hoạch và tạo câu trả lời. Knowledge, memory, tính toán, tìm kiếm, kiểm tra và thực thi chỉ là capability/tool dùng chung; không phải các AI, bot hay mô hình độc lập.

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
| [Cấu trúc repository](REPOSITORY_STRUCTURE.md) | Quy ước thư mục và quyền sở hữu |
| [Native Rebuild Policy](docs/OPENMIND_NATIVE_REBUILD_POLICY.md) | Quy tắc tự chủ mô hình, dữ liệu, mã nguồn và quyền sử dụng tài nguyên |
| [Resource Migration Plan](docs/OPENMIND_RESOURCE_MIGRATION_PLAN.md) | Kiểm kê và lộ trình chuyển tài nguyên thành hệ thống OpenMind bản địa |
| [Imported Resource Disposition](integrations/HybirdMoE/OPENMIND_RESOURCE_DISPOSITION.md) | Phân loại tài nguyên nhập khẩu, khóa checkpoint/API bên ngoài khỏi runtime |
| [Single-Model Runtime Policy](docs/HYBRID_SOLVER_REVIEWER.md) | Chỉ một mô hình OpenMind bản địa; khóa provider và mô hình phụ |
| [Live Resource Inventory](CATALOG/openmind-live-resource-inventory.json) | Danh mục SHA, kích thước và phân loại toàn bộ tài nguyên tại snapshot |
| [Inventory Guide](CATALOG/live-resource-inventory/README.md) | Cách đọc và tái tạo danh mục tài nguyên |
| [Kiểm toán cấu trúc hiện tại](docs/CURRENT_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md) | Số liệu live-tree, ranh giới tích hợp và các bước tổ chức an toàn |
| [Tài liệu tổng hợp](docs/README.md) | Mục lục kiến trúc, vận hành, governance và nghiên cứu |
| [Single Intelligence Architecture](docs/SINGLE_INTELLIGENCE_ARCHITECTURE.md) | Một AI core, một model, nhiều capability dạng công cụ |
| [Unified Runtime HLD](docs/OPENMIND_UNIFIED_RUNTIME_HLD.md) | Luồng request, policy, audit và execution |
| [Native local runtime](docs/AI_GENERATIVE_RUNTIME.md) | Cấu hình worker OM-0 và chạy AI cục bộ |
| [Mộc identity decision](docs/OPENMIND_IDENTITY_DECISION.md) | Tên gọi của bộ não duy nhất và quy tắc một model |
| [Local Web Search](deploy/search/README.md) | Tìm kiếm Internet qua SearXNG local, không dùng API AI |
| [Personal Assistant Setup](docs/OPENMIND_PERSONAL_ASSISTANT_SETUP.md) | Chuẩn bị máy, huấn luyện OM-0, bộ nhớ local và nghiệm thu offline |
| [OpenMind Native Training](docs/OPENMIND_TRAINING_INTEGRATION.md) | Pipeline huấn luyện bản địa duy nhất của OpenMind |
| [Training Readiness](docs/OPENMIND_TRAINING_READINESS.md) | Preflight phần cứng, corpus, thiết lập Windows và cổng trước huấn luyện |
| [Training ecosystem references](docs/OPEN_TRAINING_ECOSYSTEM.md) | Tài liệu nghiên cứu bên ngoài, không phải model/backend của OpenMind |
| [Local training assets](training-assets/README.md) | Kiểm kê tài nguyên local; không tải model hoặc dataset từ dịch vụ bên ngoài |
| [Research source archive](sources/ai-ecosystem/training/README.md) | 12 upstream source repositories chỉ dùng làm tài liệu tham khảo, không thuộc runtime |
| [Training integration](docs/OPENMIND_TRAINING_INTEGRATION.md) | Tích hợp backend huấn luyện vào Foundation Models, adapters, agents và governance |
| [Deployment](deploy/README.md) | Docker Compose, native OM-0 worker, API và host extensions |
| [AI resource map](ai/README.md) | Registry Agent, Bot, Skill, Prompt, Expert và AI systems |

## Kiến trúc ở mức cao

```text
Local CLI / Host Process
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

- **Mộc (OM-0):** mô hình decoder-only byte-level duy nhất được phép dùng trong canonical runtime; hiện khởi tạo ngẫu nhiên và cần checkpoint đã huấn luyện, đánh giá.
- **ModelProviderRouter:** bị khóa vào đúng một provider native OM-0 qua stdio; không có provider AI thay thế hoặc fallback.
- **Phạm vi hiện tại:** chỉ xử lý văn bản. Âm thanh, hình ảnh và video đang **FROZEN**; không bật adapter, model hoặc pipeline cho các modality này.
- **UnifiedMemory:** fact ledger có provenance, scope và sự kiện retract/supersede. Local Assistant adapter hiện dùng lexical recall, không phải vector semantic search.
- **CapabilityRuntime:** thực thi các capability đã đăng ký theo DAG có giới hạn; không tự cấp quyền side effect.
- **Governance / HostAgent:** kiểm tra policy, approval và audit trước khi thực hiện hành động có tác động bên ngoài.

## Cách sử dụng

- OpenMind không cung cấp giao diện chat trên trình duyệt và không phải dịch vụ AI dạng website.
- `index.html` chỉ là trang thông tin dự án; nó không khởi chạy hoặc gọi mô hình.
- Giao diện chat web cũ đã được loại khỏi sản phẩm. Luồng sử dụng hiện tại là CLI cục bộ; Node.js khởi chạy worker Python/PyTorch qua pipe riêng khi cần suy luận.
- Lệnh `/calc <biểu thức>` dùng bộ tính toán xác định; lệnh `/search <từ khóa>` truy vấn SearXNG local để trả kết quả Internet. Đây là tìm kiếm web thông thường, không phải gọi AI API; kết quả hiện được hiển thị trực tiếp, chưa được Mộc tự động tổng hợp trong CLI.
- Worker chạy như tiến trình nền trong phiên làm việc, không mở cổng model HTTP. Một dịch vụ daemon luôn bật cùng hệ điều hành chưa được triển khai.

## Huấn luyện và dữ liệu

OpenMind có kiến trúc OM-0, tokenizer byte-level, training pipeline và worker suy luận local do dự án tự triển khai. OM-0 hiện khởi tạo ngẫu nhiên; repository chưa có checkpoint đã huấn luyện và đánh giá để phát hành.

Pipeline chuẩn chỉ sử dụng `openmind-native-corpus` và `om0-native`. Trainer tách train/validation theo tài liệu nguồn, hỗ trợ gradient accumulation và có lệnh đánh giá checkpoint trên corpus độc lập đã được phê duyệt. Công cụ preflight chỉ đọc thông tin phần cứng, dung lượng đĩa và trạng thái manifest; không tải dữ liệu hoặc khởi tạo trọng số. Không sử dụng API suy luận bên ngoài, không lấy checkpoint của model khác làm trọng số OpenMind và không dùng framework bên ngoài làm backend thực thi. PyTorch chỉ là thư viện tính toán/autograd.

Các repository, framework, dataset và model bên ngoài trong `sources/` hoặc khu vực archive chỉ là tài liệu nghiên cứu. Chúng không phải tài nguyên OpenMind sở hữu, không được tự động tải, huấn luyện hoặc đưa vào runtime. Xem [Native Rebuild Policy](docs/OPENMIND_NATIVE_REBUILD_POLICY.md) và [OpenMind Native Training](docs/OPENMIND_TRAINING_INTEGRATION.md). Mọi nguồn dữ liệu đưa vào huấn luyện phải có license, quyền sử dụng, provenance và kiểm tra quyền riêng tư rõ ràng.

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
| External model weights | Không được dùng làm trọng số của mô hình OpenMind; chỉ giữ làm tài liệu tham khảo có provenance |
| External training frameworks | Có script clone; chưa được nối vào runtime hoặc pipeline huấn luyện OM-0 |
| Datasets | Tải theo lựa chọn rõ ràng; license và nguồn dữ liệu thành phần cần được rà soát |
| Audio / image / video | **FROZEN** — chưa thuộc phạm vi triển khai hiện tại; mã thử nghiệm nếu có vẫn không hoạt động trong runtime chuẩn |
| Memory | Có UnifiedMemory; local assistant retrieval là lexical, không phải embedding search |
| Tool execution | Chỉ qua HostAgent, authorization, approval và audit của host |
| Browser chat UI | Đã loại khỏi sản phẩm; OpenMind tập trung vào runtime AI cá nhân chạy cục bộ |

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
