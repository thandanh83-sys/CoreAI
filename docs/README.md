# OpenMind — Documentation Index

Trang này là mục lục tập trung cho tài liệu trong `docs/`. Các tài liệu được nhóm theo mục đích sử dụng; **đường dẫn và vị trí file hiện có được giữ nguyên** để tránh làm hỏng liên kết, script, workflow hoặc tham chiếu từ catalog.

## Bắt đầu từ đây

- [Cấu trúc repository](../REPOSITORY_STRUCTURE.md) — bản đồ thư mục chuẩn, trách nhiệm từng miền và quy tắc di chuyển/xóa an toàn.

- [Bản đồ tài nguyên AI](../ai/README.md) — điểm điều hướng cho Agents, Bots, Skills, Prompts, shared Experts và runtime AI.
- [Registry Agent](../agents/registry.json) và [Registry chuyên gia](../experts/registry.json) — discovery pointers, không thay thế registry runtime.

| Tài liệu | Dùng khi cần |
|---|---|
| [OpenMind Generative AI — Unified System Architecture](OPENMIND_GENERATIVE_AI_ARCHITECTURE.md) | Kiến trúc hợp nhất AI tạo sinh: một entrypoint, 5 lớp trách nhiệm, provider, agent, bot, knowledge, governance và giới hạn implementation |
| [Unified Runtime Architecture HLD](OPENMIND_UNIFIED_RUNTIME_HLD.md) | HLD chi tiết: stage 0–7, control/data/feedback flow, contracts, governance và audit |
| [Tổng quan OpenMind](OPENMIND_OVERVIEW.md) | Hiểu mục tiêu, ranh giới runtime/source và trạng thái hiện tại |
| [Kiểm kê toàn bộ file](OPENMIND_FILE_INVENTORY.md) | Tra cứu đường dẫn, số lượng file và submodule |
| [Kiểm toán repository](OPENMIND_REPOSITORY_AUDIT.md) | Xem kết quả audit và các quyết định kỹ thuật đã ghi nhận |
| [Lộ trình học](OPENMIND_LEARNING_PATH.md) | Đọc tài liệu theo thứ tự |
| [MVP baseline](MVP_BASELINE.md) | Xác định phạm vi nền tảng tối thiểu |
| [Báo cáo dọn dẹp repository](REPOSITORY_CLEANUP_AUDIT.md) | Quyết định giữ/xóa sau khi rà soát toàn bộ main |

## Kiến trúc và thành phần

- [Master Architecture Map & Development Direction](OPENMIND_RUNTIME_ARCHITECTURE.md) — bản đồ toàn hệ sinh thái, luồng cộng tác, governance và lộ trình phát triển.

- [Bản đồ kiến trúc toàn bộ file OpenMind](OPENMIND_FILE_ARCHITECTURE.md)
- [Kiến trúc thư viện](LIBRARY_ARCHITECTURE.md)
- [Kiến trúc tham chiếu OM1](OM1_ARCHITECTURE_REFERENCE.md)
- [OM-0 — Foundation model và hướng dẫn huấn luyện](../library/foundation_models/README.md)
- [Kiến trúc nền tảng AI hợp nhất](UNIFIED_AI_PLATFORM_ARCHITECTURE.md)
- [Generative Runtime hợp nhất: model, agent, bot, proxy, platform và metadata](OPENMIND_GENERATIVE_UNIFICATION.md)
- [Tích hợp tác tử AI](AI_AGENT_INTEGRATION.md)
- [Hệ thống agent bot](AGENT_BOT_SYSTEM.md)
- [Bộ nhớ hợp nhất](UNIFIED_MEMORY.md)
- [Kiến trúc module GDScript](GDSCRIPT_MODULE_ARCHITECTURE.md)
- [Kiến trúc proxy](PROXY_ARCHITECTURE.md)
- [Sổ đăng ký hệ sinh thái](ECOSYSTEM_REGISTRY.md)
- [Intelligence Architecture](INTELLIGENCE_ARCHITECTURE.md) — phân biệt Agent, Bot, Expert, Capability và AI methods.
- [Intelligence Network](INTELLIGENCE_NETWORK.md) — identity, edges và availability semantics.

## Lộ trình và bản đồ năng lực

- [Bản đồ chiều rộng AI của OpenMind](OPENMIND_AI_BREADTH_MAP.md)
- [Lộ trình triển khai OpenMind](OPENMIND_IMPLEMENTATION_ROADMAP.md)
- [Kế hoạch tự phát triển OpenMind](OPENMIND_SELF_DEVELOPMENT_MASTER_PLAN.md)
- [Phòng thí nghiệm kết hợp và va chạm năng lực](../experiments/capability-fusion-lab/README.md)
- [Bản đồ hệ sinh thái nền tảng](PLATFORM_ECOSYSTEM_MAP.md)
- [Lộ trình agent nền tảng](PLATFORM_AGENT_ROADMAP.md)
- [Catalog năng lực mở rộng](EXPANDED_CAPABILITY_CATALOG.md)
- [Mở rộng vai trò agent tương lai](FUTURE_AGENT_ROLE_EXPANSION.md)
- [Skill Forge](SKILL_FORGE.md)
- [Agent Competency Training](AGENT_COMPETENCY_TRAINING.md) — curriculum riêng cho task bots.
- [General Agent Competency Training](GENERAL_AGENT_COMPETENCY_TRAINING.md) — curriculum cho primary general profile.
- [Registered Agent Competency Training](REGISTERED_AGENT_COMPETENCY_TRAINING.md) — curriculum cho Agent components đã đăng ký.

## Governance, hợp đồng và kiểm định

- [Governance](GOVERNANCE.md)
- [Production Security Acceptance](PRODUCTION_SECURITY_ACCEPTANCE.md) — repository controls và external deployment gates.
- [Quy tắc phân loại](CLASSIFICATION_RULES.md)
- [Audit network profile](NETWORK_PROFILE_AUDIT.md)
- [Chính sách metadata HTML](HTML_METADATA_POLICY.md)
- [Hướng dẫn thêm component](ADDING_COMPONENTS.md)
- [Trạng thái import nguồn](IMPORT_STATUS.md)
- [Thông báo bản quyền bên thứ ba](THIRD_PARTY_NOTICES.md)

## Nghiên cứu và đánh giá nguồn

- [Các trường phái AI và nghiên cứu](AI_PARADIGMS_AND_RESEARCH.md)
- [Đánh giá hệ sinh thái AI](AI_ECOSYSTEM_SOURCE_REVIEW.md)
- [Android](ANDROID_PLATFORM_SOURCE_REVIEW.md)
- [Apple](APPLE_PLATFORM_SOURCE_REVIEW.md)
- [Claude Code](CLAUDE_CODE_SOURCE_REVIEW.md)
- [DeepSeek](DEEPSEEK_SOURCE_REVIEW.md)
- [Dungeon](DUNGEON_SOURCE_REVIEW.md)
- [Google ADK JS](GOOGLE_ADK_JS_SOURCE_REVIEW.md)
- [Google OSINT](GOOGLE_OSINT_SOURCE_REVIEW.md)
- [Tri thức và truy xuất](KNOWLEDGE_RETRIEVAL_SOURCE_REVIEW.md)
- [LangExtract](LANGEXTRACT_SOURCE_REVIEW.md)
- [OpenAI](OPENAI_SOURCE_REVIEW.md)
- [Plants vs. Zombies](PLANTS_VS_ZOMBIES_SOURCE_REVIEW.md)
- [Chất lượng prompt](PROMPT_QUALITY_SOURCE_REVIEW.md)

## Nhật ký và lưu trữ kinh nghiệm

- [Nhật ký phát triển AI](AI_DEVELOPMENT_LOG.md)
- [Kho lưu trữ trải nghiệm](EXPERIENCE_ARCHIVE.md)

## Quy ước duy trì tài liệu

1. Tài liệu kiến trúc, governance, lộ trình và source review tiếp tục nằm trong `docs/`.
2. Schema máy đọc được đặt trong `schemas/`; cấu hình mẫu đặt trong `configs/`.
3. Component có thể tái sử dụng đặt trong `library/`; mã nguồn upstream và submodule chỉ để tham khảo đặt trong `sources/`.
4. Catalog và provenance có cấu trúc đặt trong `CATALOG/`; không sao chép chúng thành bản thứ hai trong tài liệu Markdown.
5. Trước khi di chuyển hoặc đổi tên file, phải rà soát import, liên kết Markdown, manifest, workflow, script và Git submodule path.
6. Không biến tài liệu nghiên cứu hoặc bản ghi đề xuất thành runtime component nếu chưa có manifest, kiểm thử và review phù hợp.


## Runtime gateway và multimodal

- [Hướng dẫn triển khai Generative API](../deploy/README.md)
- [Kiến trúc AI tạo sinh hợp nhất](OPENMIND_GENERATIVE_AI_ARCHITECTURE.md)
- [Production acceptance và security gates](OPENMIND_PRODUCTION_ACCEPTANCE.md)
- [Proxy và Model Gateway](PROXY_ARCHITECTURE.md)
- [Unified Runtime HLD](OPENMIND_UNIFIED_RUNTIME_HLD.md)
- [Multimodal Adapter Registry](../library/data_and_model_adapters/multimodal_adapter_registry/README.md)
- [Model Gateway component](../library/adapters/model_gateway/component.json)
