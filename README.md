<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# OpenMind

<p align="center"><u><em>Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></u></p>

<p align="center">
  <a href="https://thandanh83-sys.github.io/OpenMind/"><strong>MỞ WEBSITE</strong></a>
  &nbsp;·&nbsp;
  <a href="https://thandanh83-sys.github.io/OpenMind/assistant.html"><strong>MỞ TRỢ LÝ AI</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/thandanh83-sys/OpenMind"><strong>XEM MÃ NGUỒN</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/thandanh83-sys/OpenMind/actions"><strong>KIỂM TRA CI</strong></a>
</p>

OpenMind là dự án nghiên cứu và phát triển trí tuệ nhân tạo. Dự án **tổ chức tri thức**, xây dựng các thành phần có hợp đồng rõ ràng và kết nối chúng thành quy trình có thể kiểm tra. Website được thiết kế như một trang giới thiệu gọn, còn repository lưu toàn bộ tài nguyên, mã nguồn và hồ sơ kỹ thuật phía sau.

> **Tư tưởng cốt lõi:** *Nói đúng điều đã làm được, giữ rõ điều chưa triển khai và luôn để lại đường truy ngược về nguồn.*

## Website và AI Workspace

Website giới thiệu vẫn giữ nguyên tại `index.html`. Giao diện trợ lý AI nằm tại [`assistant.html`](assistant.html), dùng API xác thực của `OpenMindGenerativeRuntime`. GitHub Pages chỉ phục vụ tài nguyên tĩnh; để chat thật cần triển khai API backend riêng.

- Giao diện workspace: `css/assistant.css` và `js/assistant.js`.
- Xác thực phiên: `GET /v1/session`; gửi chat: `POST /v1/requests`.
- Local voice adapters: `library/data_and_model_adapters/local_speech_runtime/` (whisper.cpp + Piper, opt-in).
- Hướng dẫn cấu hình API/CORS: [`docs/ASSISTANT_WORKSPACE.md`](docs/ASSISTANT_WORKSPACE.md).
- **Trợ lý tự host hoàn toàn:** [`docs/SELF_HOSTED_ASSISTANT_SETUP.md`](docs/SELF_HOSTED_ASSISTANT_SETUP.md) — OM-0 local model server, ROOT/local assistant loop, STT, TTS, persistent memory, kiểm thử và giới hạn bảo mật.

## Hai không gian trên website

| Màn hình | Nội dung |
|---|---|
| **Trang chủ** | Giới thiệu OpenMind, thông điệp dự án, chỉ số component và agent manifest hiện được hiển thị. |
| **Chức năng** | Sáu nhóm năng lực: tác tử & điều phối; prompt & hợp đồng; tri thức & bộ nhớ; kết nối mô hình; thư viện thành phần; kiểm định & an toàn. |

Giao diện có **chế độ sáng/tối**, menu thả xuống, điều hướng theo hash và bố cục responsive. Typography của website dùng *Times New Roman*; hệ màu xoay quanh sắc xanh, nền sáng và nền xanh đêm. Không có trang tài liệu thứ ba được nhúng vào giao diện chính: hai màn hình trên là toàn bộ luồng điều hướng của website.

## Bản đồ tài nguyên

| [`REPOSITORY_STRUCTURE.md`](REPOSITORY_STRUCTURE.md) | Sơ đồ thư mục chuẩn và ranh giới Agent, Bot, Skill, Prompt, Expert, AI và mã thực thi |

| Đường dẫn | Vai trò |
|---|---|
| [`index.html`](index.html) | Khung giao diện và hai màn hình Trang chủ / Chức năng |
| [`css/openmind.css`](css/openmind.css) | Design tokens, theme sáng/tối, bố cục và responsive |
| [`js/main.js`](js/main.js) | Chuyển màn hình, menu, theme và trạng thái điều hướng |
| [`assets/svg-library/`](assets/svg-library/README.md) | Thư viện SVG dùng chung, phẳng, có registry nguồn |
| [`library/`](library/README.md) | Component và agent manifest được registry nhận diện |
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
| [`library/machine_learning/`](library/machine_learning/README.md) | Bayesian, KNN, Decision Tree, Probab