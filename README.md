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

OpenMind là hệ sinh thái AI dạng module. Repository tổ chức foundation model, model routing, agent/bot orchestration, deterministic capabilities, knowledge, memory, multimodal adapters, governance và giao diện web trong các miền có hợp đồng riêng.

> **Nguyên tắc:** chỉ mô tả năng lực là sẵn sàng khi implementation, dependency, quyền truy cập và kiểm thử tương ứng đã được xác minh.

## Bắt đầu

| Tài liệu | Mục đích |
|---|---|
| [Cấu trúc repository](REPOSITORY_STRUCTURE.md) | Quy ước thư mục và quyền sở hữu |
| [Tài liệu tổng hợp](docs/README.md) | Mục lục kiến trúc, vận hành, governance và nghiên cứu |
| [Generative AI Architecture](docs/OPENMIND_GENERATIVE_AI_ARCHITECTURE.md) | Kiến trúc runtime tạo sinh hợp nhất |
| [Unified Runtime HLD](docs/OPENMIND_UNIFIED_RUNTIME_HLD.md) | Luồng request, policy, audit và execution |
| [Self-Hosted Assistant Setup](docs/SELF_HOSTED_ASSISTANT_SETUP.md) | Cấu hình OM-0, speech local và memory |
| [Open LLM Training Ecosystem](docs/OPEN_TRAINING_ECOSYSTEM.md) | OLMo, LLM360, Nanotron, GPT-NeoX và phân biệt training artifacts/open weights |
| [Deployment](deploy/README.md) | Docker Compose, API, OM-0 service và host extensions |
| [AI resource map](ai/README.md) | Registry Agent, Bot, Skill, Prompt, Expert và AI systems |

## Kiến trúc ở mức cao

```text
Web / CLI / API
      |
Authenticated platform ingress
      |
Generative Runtime
      |
Unified Runtime
  |       |        |
Agents  Capabilities  Knowledge / Memory
      |
Governance + approval
      |
HostAgent (side effects only)
      |
Audited output
```

Các thành phần nền tảng:

- **OM-0:** mô hình decoder-only byte-level do OpenMind triển khai; khởi tạo ngẫu nhiên và cần huấn luyện bằng corpus được phép sử dụng.
- **ModelProviderRouter:** chọn provider/adapter được host inject; không tự tạo client hoặc lấy credential.
- **Local Speech Runtime:** adapter opt-in cho whisper.cpp (STT) và Piper (TTS); host phải cài binary và model.
- **UnifiedMemory:** fact ledger có provenance, scope và sự kiện retract/supersede. Local Assistant adapter hiện dùng lexical recall, không phải vector semantic search.
- **CapabilityRuntime:** thực thi các capability đã đăng ký theo DAG có giới hạn; không tự cấp quyền side effect.
- **Governance / HostAgent:** kiểm tra policy, approval và audit trước khi thực hiện hành động có tác động bên ngoài.

## Giao diện và API

- `index.html` là website giới thiệu tĩnh.
- `assistant.html` là AI Workspace.
- GitHub Pages chỉ phục vụ tài nguyên tĩnh. Chat thật cần Generative API backend được triển khai và cấu hình.
- API ingress sử dụng session/authentication và request contract; không tin identity do client tự khai báo.

## Huấn luyện và dữ liệu

OpenMind có mã nguồn OM-0 và training smoke-test pipeline riêng. OM-0 khởi tạo ngẫu nhiên, không phải checkpoint pretrained thương mại. Xem [hướng dẫn hệ sinh thái training mở](docs/OPEN_TRAINING_ECOSYSTEM.md) để khảo sát các dự án công bố training code, dữ liệu, checkpoint và logs như OLMo/OLMo-core, LLM360, Nanotron và GPT-NeoX.

Không coi “open weights” là đồng nghĩa với “mở toàn bộ quy trình huấn luyện”. Trước khi dùng bất kỳ corpus, tokenizer, checkpoint hay framework nào, phải xác minh license và provenance của từng thành phần. Các dự án bên ngoài trong tài liệu hiện là tài liệu tham khảo; không có nghĩa chúng đã được tích hợp vào runtime OpenMind.

## Chạy kiểm thử

Từ repository root:

```bash
npm --prefix library test
```

Các kiểm thử chuyên biệt và kiểm tra Python được ghi trong README của từng miền. Kết quả test code không chứng minh model checkpoint, speech models, identity provider, host extensions hoặc deployment production đã được cài trên máy đích.

## Giới hạn readiness cần giữ rõ

| Thành phần | Trạng thái cần hiểu đúng |
|---|---|
| OM-0 | Có kiến trúc, training pipeline và local server; chất lượng phụ thuộc corpus/checkpoint được huấn luyện và đánh giá |
| STT/TTS | Có adapter; binary, voice/model files và quyền sử dụng do host cung cấp |
| Memory | Có UnifiedMemory; local assistant retrieval là lexical, không phải embedding search |
| Multimodal | Registry/router có contract; từng modality cần processor thực tế được đăng ký |
| Tool execution | Chỉ qua HostAgent, authorization, approval và audit của host |
| Website AI Workspace | Frontend tĩnh; cần backend để chat thực tế |

Không commit credentials, private datasets, model weights, voice assets hoặc memory data. Không public inference ports trực tiếp ra Internet. Kiểm tra license và provenance của mọi model/binary trước khi sử dụng.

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

Tài liệu README của mã nguồn upstream trong `sources/` được giữ nguyên để bảo toàn hướng dẫn và provenance của tác giả gốc.
