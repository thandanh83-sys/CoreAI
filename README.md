<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# OpenMind

<p align="center"><u><em>Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></u></p>

<p align="center">
  <a href="https://thandanh83-sys.github.io/OpenMind/"><strong>MỞ WEBSITE</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/thandanh83-sys/OpenMind"><strong>XEM MÃ NGUỒN</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/thandanh83-sys/OpenMind/actions"><strong>KIỂM TRA CI</strong></a>
</p>

OpenMind là dự án nghiên cứu và phát triển trí tuệ nhân tạo. Dự án **tổ chức tri thức**, xây dựng các thành phần có hợp đồng rõ ràng và kết nối chúng thành quy trình có thể kiểm tra. Website được thiết kế như một trang giới thiệu gọn, còn repository lưu toàn bộ tài nguyên, mã nguồn và hồ sơ kỹ thuật phía sau.

> **Tư tưởng cốt lõi:** *Nói đúng điều đã làm được, giữ rõ điều chưa triển khai và luôn để lại đường truy ngược về nguồn.*

## Ba không gian trên website

| Màn hình | Nội dung |
|---|---|
| **Trang chủ** | Giới thiệu OpenMind, thông điệp dự án, chỉ số component và agent manifest hiện được hiển thị. |
| **Chức năng** | Sáu nhóm năng lực: tác tử & điều phối; prompt & hợp đồng; tri thức & bộ nhớ; kết nối mô hình; thư viện thành phần; kiểm định & an toàn. |
| **Trợ lý AI** | Không gian chat riêng tại `assistant.html`, kết nối tới Generative Runtime qua API do host cấu hình. |

Giao diện có **chế độ sáng/tối**, menu thả xuống, điều hướng theo hash và bố cục responsive. Typography của website dùng *Times New Roman*; hệ màu xoay quanh sắc xanh, nền sáng và nền xanh đêm. Trang chủ và Chức năng là hai màn hình giới thiệu; Trợ lý AI là trang làm việc riêng. GitHub Pages chỉ phục vụ giao diện tĩnh, không tự chạy model hay API.

## Bản đồ tài nguyên

| [`REPOSITORY_STRUCTURE.md`](REPOSITORY_STRUCTURE.md) | Sơ đồ thư mục chuẩn và ranh giới Agent, Bot, Skill, Prompt, Expert, AI và mã thực thi |

| Đường dẫn | Vai trò |
|---|---|
| [`index.html`](index.html) | Khung giao diện và hai màn hình giới thiệu Trang chủ / Chức năng |
| [`assistant.html`](assistant.html) | Giao diện trợ lý AI dark workspace; chat, push-to-talk, tệp đính kèm và phát âm thanh từ API host |
| [`css/assistant.css`](css/assistant.css), [`js/assistant.js`](js/assistant.js) | Giao diện chat responsive và client cho `/v1/requests` |
| [`js/assistant-config.js`](js/assistant-config.js) | Cấu hình API URL và actor ID không chứa secret |
| [`css/openmind.css`](css/openmind.css) | Design tokens, theme sáng/tối, bố cục và responsive |
| [`js/main.js`](js/main.js) | Chuyển màn hình, menu, theme và trạng thái điều hướng |
| [`assets/svg-library/`](assets/svg-library/README.md) | Thư viện SVG dùng chung, phẳng, có registry nguồn |
| [`library/`](library/README.md) | Component và agent manifest được registry nhận diện |
| [Document RAG](library/knowledge_systems/document_rag/README.md) | Chunking, embeddings qua adapter host, vector retrieval theo tenant và provenance |
| [MCP Tool Bridge](library/agent_systems/mcp_tool_bridge/README.md) | Khám phá tool allowlist, kiểm tra quyền và approval gate qua host transport |
| [Local Speech Adapter](library/data_and_model_adapters/local_speech_adapter/README.md) | Whisper.cpp STT và Piper TTS chạy local khi host cài binary/model |

| [`CapabilityRuntime`](library/capabilities/README.md) | 11 năng lực nền hợp nhất, chạy DAG có giới hạn, có kiểm soát lỗi và bàn giao HostAgent |
| [`library/foundation_models/openmind_lm.py`](library/foundation_models/openmind_lm.py) | CLI OM-0 và lớp tương thích ngược |
| [`library/foundation_models/om0_model.py`](library/foundation_models/om0_model.py) | Tokenizer, cấu hình và kiến trúc Transformer OM-0 |
| [`library/foundation_models/om0_training.py`](library/foundation_models/om0_training.py) | Đọc corpus, kiểm tra dữ liệu, huấn luyện và checkpoint |
| [`library/foundation_models/om0_server.py`](library/foundation_models/om0_server.py) | API suy luận cục bộ chỉ bind loopback |
| [`ai/registry.json`](ai/registry.json) | Bản đồ điều hướng trung tâm cho Agent, Bot, Skill, Prompt, Expert và các lớp AI dùng chung |
| [`agents/README.md`](agents/README.md) và [`agents/registry.json`](agents/registry.json) | Quy ước Agent/Bot và chỉ mục Agent trỏ đến catalog có thẩm quyền |
| [`agents/bots/registry.json`](agents/bots/registry.json) | Registry của 9 task bot được UnifiedBotRuntime nạp; capability vẫn chịu readiness gate |
| [`agents/bots/skill-prompt-registry.json`](agents/bots/skill-prompt-registry.json) | Chỉ mục liên kết Skill và Prompt riêng của từng task bot |
| [`experts/registry.json`](experts/registry.json) | Chỉ mục chuyên gia dùng chung và capability nền |
| [`experiments/capability-fusion-lab/`](experiments/capability-fusion-lab/README.md) | Ma trận giả thuyết và phòng thí nghiệm va chạm |
| [`docs/OPENMIND_REPOSITORY_MAP.md`](docs/OPENMIND_REPOSITORY_MAP.md) | Bản đồ tổng thể repository, các miền hệ thống và luồng request |
| [`docs/OPENMIND_FILE_ARCHITECTURE.md`](docs/OPENMIND_FILE_ARCHITECTURE.md) | Bản đồ từng file, I/O contract, lifecycle và composability |
| [`library/machine_learning/`](library/machine_learning/README.md) | Bayesian, KNN, Decision Tree, Probability Averaging Ensemble, K-Means, Q-Learning và recommender |
| [`sources/`](sources/README.md) | Snapshot, submodule và tư liệu upstream để nghiên cứu |
| [`CATALOG/`](CATALOG/index.json) | Catalog component, agent, nền tảng, dependency và khoảng trống |
| [`CATALOG/system-manifest.json`](CATALOG/system-manifest.json) | Bản khai báo toàn hệ thống, namespace, nguồn chuẩn, lớp runtime, quyền hạn và vòng đời |
| [`docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md`](docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md) | Kiến trúc tổng thể AI tạo sinh OpenMind: một entrypoint, 5 lớp, model, agent, bot, tri thức, governance và execution |
| [`docs/OPENMIND_ASSISTANT_IMPLEMENTATION_STATUS.md`](docs/OPENMIND_ASSISTANT_IMPLEMENTATION_STATUS.md) | Trạng thái tính năng trợ lý AI, adapter mới và các điều kiện triển khai còn lại |
| [`docs/OPENMIND_ASSISTANT_PRODUCT_BLUEPRINT.md`](docs/OPENMIND_ASSISTANT_PRODUCT_BLUEPRINT.md) | Audit baseline, phân lớp sản phẩm và lộ trình phát triển trợ lý AI P0–P7 |
| [`docs/OPENMIND_UNIFIED_RUNTIME_HLD.md`](docs/OPENMIND_UNIFIED_RUNTIME_HLD.md) | HLD chi tiết cho Unified Runtime: stage 0–7, control/data/feedback flow, contracts và roadmap P0–P7 |
| [`docs/`](docs/README.md) | Mục lục tài liệu: kiến trúc, audit, governance, review nguồn và lộ trình |
| [`configs/`](configs/README.md) | Profile cấu hình mẫu và ranh giới vận hành |
| [`schemas/`](schemas/) | Schema và hợp đồng dữ liệu |
| [`skills/`](skills/README.md) | Skill độc lập cho Agent và task bot, mỗi file có ID riêng |
| [`prompts/`](prompts/README.md) | Prompt độc lập, liên kết một-một với Skill |
| [`playbooks/`](playbooks/README.md) | Quy trình tác vụ được mô tả và review |
| [`knowledge/`](knowledge/README.md) | Tri thức tuyển chọn, có provenance |
| [`experiments/`](experiments/README.md) | Thử nghiệm và benchmark |
| [`tools/`](tools/benchmarks/README.md), [`scripts/`](scripts/) | Công cụ kiểm tra và xác thực |

## Những gì website đang giới thiệu

- **Tác tử và điều phối:** AgentRegistry, HostAgent và WorkflowGraphEngine tổ chức manifest, handler và các bước tác vụ theo hợp đồng.
- **Prompt và hợp đồng:** Prompt Linter và Agent Contract Builder chuẩn hóa yêu cầu, cấu trúc thông điệp và kiểm tra output.
- **Tri thức và bộ nhớ:** LocalTextSearch, KnowledgeGraph và UnifiedMemory hỗ trợ tra cứu cục bộ, quan hệ tường minh và dữ liệu có nguồn.
- **Kết nối mô hình:** ModelProviderRouter có HTTP adapter tương thích OpenAI Chat Completions, hỗ trợ Ollama cục bộ và endpoint HTTPS do host cấu hình; credential chỉ được truyền từ môi trường host.
- **Học máy:** các thuật toán phân loại, clustering, reinforcement learning và recommendation chạy cục bộ; không phải LLM.
- **Thư viện thành phần:** các component được phân loại theo trách nhiệm và trạng thái manifest.
- **Kiểm định và an toàn:** schema, validator, policy và audit hỗ trợ kiểm tra trước khi tích hợp.

Catalog hiện ghi nhận **69 component descriptor (68 enabled, 1 disabled)**, **06 Agent manifest** (trong đó 05 Agent thuộc chương trình competency training) và **09 task bot được đăng ký với UnifiedBotRuntime**. Handler được đăng ký không đồng nghĩa mọi provider, tool, modality adapter hoặc dịch vụ production đã sẵn sàng. Đây là chỉ số catalog/manifest và trạng thái đăng ký, không phải số dịch vụ production đang chạy.

OpenMind chuyển sang chiến lược **native-first**: không thêm nguồn bên ngoài theo mặc định; giữ `sources/` làm kho tham khảo; ưu tiên kết hợp component hiện có, kiểm thử va chạm, đo bằng baseline và chỉ giữ tổ hợp có bằng chứng. Bộ sinh tạo 7.402 bản ghi quan hệ, tách thành 1.833 giả thuyết cần đánh giá, 5.465 quan hệ tham chiếu platform/proxy, 95 quan hệ đã nằm trong blueprint và 9 quan hệ bị chặn do component tắt. Tổ hợp AI×AI KNN + Decision Tree đã thành component chính thức `probability-averaging-ensemble`; benchmark 40 holdout synthetic đạt 3.225/3.600 so với 3.213/3.600 của KNN và 3.176/3.600 của Decision Tree.

## Ranh giới cần đọc trước

- `library/` là nơi lưu các phần đã được chuyển hóa thành component có manifest; `sources/` là tài liệu nghiên cứu, **không tự động trở thành runtime**.
- Rule, heuristic, TF-IDF và planner xác định không được gọi nhầm là suy luận LLM.
- Provider, credential, network, shell và external write cần adapter, policy và quyền do host tin cậy kiểm soát.
- Catalog tương lai là bản đồ nghiên cứu, **không phải danh sách tính năng đã hoàn thành**. ~~Được liệt kê không có nghĩa là đã được triển khai.~~

## Chạy AI tạo sinh cục bộ

OpenMind CLI có thể dùng model server tương thích OpenAI (mặc định là Ollama) hoặc endpoint OM-0 sau khi huấn luyện. Cài Ollama, mở server rồi chạy:

```bash
ollama pull qwen2.5:3b
npm --prefix library run ai:status
npm --prefix library run ai:chat
```

Lệnh một lượt và lập kế hoạch:

```bash
npm --prefix library run ai:ask -- "Giải thích cấu trúc tế bào"
npm --prefix library run ai:plan -- "Tìm kiếm và tổng hợp ghi chú liên quan"
```

Mặc định dùng model `qwen2.5:3b` tại `http://127.0.0.1:11434/v1`. Có thể thay model/endpoint bằng `OPENMIND_MODEL`, `OPENMIND_BASE_URL`; `OPENMIND_API_KEY` chỉ dành cho endpoint HTTPS có xác thực. Chat history chỉ lưu trong RAM. Lệnh plan chỉ tạo DAG nháp, không tự thực thi agent. Model weights của Ollama được tải riêng, không lưu trong Git. OpenMind OM-0 là model native khởi tạo ngẫu nhiên; xem docs/AI_GENERATIVE_RUNTIME.md để biết hướng dẫn runtime và huấn luyện. Website GitHub Pages vẫn là trang tĩnh và không tự chạy model.

**Điểm vào duy nhất của AI tạo sinh OpenMind** là [OpenMindGenerativeRuntime](library/agent_systems/generative_runtime/), cung cấp API request `handle()`, generation, planning, bot collaboration, specialist knowledge và execution có kiểm soát. Kiến trúc tổng thể được mô tả tại [OpenMind Generative AI — Unified System Architecture](docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md); xem thêm [hướng dẫn tích hợp runtime](docs/OPENMIND_GENERATIVE_UNIFICATION.md). Runtime không tự cài platform/proxy hay chạy source-only repository. OM-0 nằm tại [library/foundation_models/openmind_lm.py](library/foundation_models/openmind_lm.py). Đây là Transformer byte-level do OpenMind tự triển khai, khởi tạo ngẫu nhiên; các teacher như Qwen3 chỉ tạo dữ liệu mẫu cục bộ, không thay thế trọng số của OM-0. Dữ liệu huấn luyện đặt trong `training-data/`, checkpoint đặt trong `artifacts/` và không commit lên Git. Quy trình sinh dữ liệu, duyệt mẫu, huấn luyện lần đầu và tiếp tục từ checkpoint được mô tả trong [docs/AI_GENERATIVE_RUNTIME.md](docs/AI_GENERATIVE_RUNTIME.md).

## Chạy website cục bộ

Repository là website tĩnh, không cần cài framework để xem giao diện:

```bash
python -m http.server 8000
```

Mở `http://localhost:8000`. Dùng web server tĩnh thay vì mở trực tiếp bằng `file://` để các đường dẫn asset hoạt động nhất quán.

## Kiểm tra dự án

Workflow chính: [OpenMind Checks](.github/workflows/openmind-checks.yml). Các nhóm kiểm tra bao gồm JavaScript, catalog tích hợp, Python, GDScript catalog, capability mở rộng, platform registry, proxy catalog và kiểm thử ledger PostgreSQL thực tế.

Một số lệnh kiểm tra thủ công:

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
python scripts/validate-config-bundle.py
python scripts/validate-benchmarks.py
python scripts/validate-contract-schemas.py
```

## Tài nguyên hình ảnh

<p align="center">
  <img src="assets/svg-library/brand-mark-light.svg" width="52" alt="OpenMind brand mark" />
  &nbsp;&nbsp;
</p>

Website dùng sprite tại `assets/svg-library/ai-interface-network-symbols.svg`; các SVG khác được quản lý trong cùng một thư mục, không chia theo dự án. Xem [quy ước thư viện SVG](assets/svg-library/README.md).

## Đọc sâu hơn

- [Hybrid MoE: kiến trúc, huấn luyện, checkpoint và inference](library/foundation_models/HYBRID_MOE.md)
- [Kiến trúc AI tạo sinh hợp nhất](docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md)
- [Hướng dẫn triển khai API và PostgreSQL](deploy/README.md)
- [Production acceptance và security gates](docs/OPENMIND_PRODUCTION_ACCEPTANCE.md)
- [Unified Runtime Architecture HLD — bản thiết kế chuẩn](docs/OPENMIND_UNIFIED_RUNTIME_HLD.md)
- [Proxy và Model Gateway](docs/PROXY_ARCHITECTURE.md)
- [Multimodal Adapter Registry](library/data_and_model_adapters/multimodal_adapter_registry/README.md)
- [Sơ đồ runtime và cộng tác Agent](docs/OPENMIND_RUNTIME_ARCHITECTURE.md)
- [Tổng quan kiến trúc](docs/OPENMIND_OVERVIEW.md)
- [Kiến trúc thư viện](docs/LIBRARY_ARCHITECTURE.md)
- [Thêm component](docs/ADDING_COMPONENTS.md)
- [Kiểm toán repository](docs/OPENMIND_REPOSITORY_AUDIT.md)
- [Trạng thái import](docs/IMPORT_STATUS.md)
- [Governance](docs/GOVERNANCE.md)
- [Bản đồ chiều rộng AI](docs/OPENMIND_AI_BREADTH_MAP.md)
- [Kế hoạch tự phát triển và kết hợp năng lực](docs/OPENMIND_SELF_DEVELOPMENT_MASTER_PLAN.md)
- [Bản đồ kiến trúc từng file](docs/OPENMIND_FILE_ARCHITECTURE.md)
- [Phòng thí nghiệm va chạm năng lực](experiments/capability-fusion-lab/README.md)
- [Các trường phái AI và nghiên cứu nguồn](docs/AI_PARADIGMS_AND_RESEARCH.md)
- [Thông báo bản quyền bên thứ ba](docs/THIRD_PARTY_NOTICES.md)

*OpenMind không được định nghĩa bởi số lượng mục trong catalog, mà bởi những gì có thể giải thích, kiểm tra và vận hành một cách có trách nhiệm.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>


Repository cleanup decisions: [docs/REPOSITORY_CLEANUP_AUDIT.md](docs/REPOSITORY_CLEANUP_AUDIT.md).
