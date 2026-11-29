# CoreAI

**Kho nghiên cứu và thư viện thành phần AI độc lập.** CoreAI phân loại theo năng lực kỹ thuật, giữ mã nguồn tham khảo riêng, và chỉ đưa thành phần đã được chuyển hóa vào runtime sau khi có hợp đồng và kiểm thử.

[![CI](https://github.com/thandanh83-sys/CoreAI/actions/workflows/coreai-checks.yml/badge.svg?branch=main)](https://github.com/thandanh83-sys/CoreAI/actions/workflows/coreai-checks.yml)
![Components](https://img.shields.io/badge/components-56-brightgreen)
![Agents](https://img.shields.io/badge/agents-5-blue)

## Bản đồ repository

| Đường dẫn | Vai trò |
|---|---|
| `library/` | Component/system/agent hoạt động; registry đọc manifest `component.json` |
| `sources/` | Kho nguồn tham khảo được phân loại theo chức năng; không tự động thực thi ([Source index](sources/README.md)) |
| `CATALOG/` | Danh mục component đang phát hiện, agent, taxonomy và lịch sử nghiên cứu |
| `docs/` | Kiến trúc, nhật ký AI, kiểm định nguồn và hướng dẫn |
| `configs/` | Cấu hình/profile phụ trợ và cấu hình nền tảng mẫu |
| `schemas/` | Schema giao tiếp chuẩn giữa thiết bị và CoreAI |
| `prompts/` | System prompt, meta-prompt và prompt có phiên bản |
| `playbooks/` | Quy trình tác vụ có đầu vào, bước chạy và tiêu chí hoàn tất |
| `knowledge/` | Tri thức đã tuyển chọn, có nguồn và phiên bản |
| `experiments/` | Benchmark, thử nghiệm và log nghiên cứu |

## Bắt đầu học CoreAI theo một lộ trình

- **[Lộ trình học tập và bản đồ catalog mở rộng](docs/COREAI_LEARNING_PATH.md)** là trang điều hướng chính: học core trước, chọn một nhánh chuyên sâu sau, và phân biệt phần đã có với phần chỉ là đề xuất/tham khảo.
- **[200 vai trò agent tương lai](docs/FUTURE_AGENT_ROLE_EXPANSION.md)**: taxonomy đề xuất liên kết với 21 vai trò nền; không phải 200 agent đang chạy.
- Trình tự ngắn: [Architecture Overview](docs/COREAI_OVERVIEW.md) → [Library Architecture](docs/LIBRARY_ARCHITECTURE.md) → [Adding Components](docs/ADDING_COMPONENTS.md) → [Implementation Roadmap](docs/COREAI_IMPLEMENTATION_ROADMAP.md).


## Trạng thái hiện tại

- **56 component enabled** được phát hiện từ manifest trong `library/`, bao gồm HostAgent ở trạng thái experimental.
- **5 agent** có type `agent`; system điều phối không bị tính nhầm thành agent.
- **55 mục** trong `CATALOG/modules.json` là ledger lịch sử/nguồn tham khảo, không phải số component đang chạy.
- Không có kết luận rằng các heuristic/rule engine là mô hình LLM hay autonomous reasoning.

## Kiến trúc AI hợp nhất đa nền tảng

- [Unified AI Platform Architecture](docs/UNIFIED_AI_PLATFORM_ARCHITECTURE.md): kiến trúc đích cho iOS, Android, Web, CLI và automation dùng chung gateway, orchestration và data contracts.
- [Platform Agent Roadmap](docs/PLATFORM_AGENT_ROADMAP.md): 6 nhóm, 21 vai trò; đánh dấu phần có sẵn một phần và phần chưa triển khai.
- [CoreAI Implementation Roadmap](docs/COREAI_IMPLEMENTATION_ROADMAP.md): thứ tự triển khai gateway, orchestration, storage, adapters, guardrails và operations với tiêu chí hoàn thành từng giai đoạn.
- [Platform request schema](schemas/platform-request-envelope.schema.json): hợp đồng JSON đầu vào thống nhất.
- [Configuration pack](configs/README.md): bộ profile platform, provider, storage, agent, retrieval, tool policy, security và observability; các file mẫu chưa được runtime tự nạp.
- [Platform configuration example](configs/platform/ai-platform.example.ini): cấu hình tổng hợp có liên kết tới các profile con.
- [Resource taxonomy](CATALOG/resource-taxonomy.json): nhãn đa chiều AI_TYPE, IND, SUB và USE.

## Experience Memory foundation

- [Experience Archive](library/memory_systems/experience_archive/): bounded, scope-filtered run metadata, compact step traces and structured evaluation outcomes.
- [Experience Archive guide](docs/EXPERIENCE_ARCHIVE.md): record contract, privacy rules, retention and integration boundary.
- [Skill Forge](library/evolution/skill_forge/): mines recurring, evaluator-approved capability sequences into non-executable proposals for human review ([guide](docs/SKILL_FORGE.md)).
- HostAgent can optionally enforce ScopeRouter and SafetyInvariantChecker preflight, append metadata-only AuditLogger decisions before execution, and record run metadata in ExperienceArchive. Audit append failure blocks execution; raw prompts and model outputs are not persisted.
- The archive is metadata-only: raw prompts, inputs, model outputs and free-form error strings are rejected. Skill Forge does not generate code or publish components.

## Memory, governance and evolution foundations

- [Unified Memory](library/memory_systems/unified_memory/): local provenance-backed fact ledger with scoped exact queries and non-destructive retraction/supersession ([guide](docs/UNIFIED_MEMORY.md)).
- [Governance Plane](docs/GOVERNANCE.md): [Scope Router](library/governance/scope_router/), [Safety Invariant Checker](library/governance/safety_invariant_checker/) and [Audit Logger](library/governance/audit_logger/). These are local policy/audit foundations, not a complete authentication, approval or sandbox service.
- [Goal contract schema](schemas/goal-contract.schema.json), [skill manifest schema](schemas/skill-manifest.schema.json) and [memory fact schema](schemas/memory-fact.schema.json).
- [Evolution Engine](library/evolution/evolution_engine/): baseline/candidate benchmark comparison only; no code generation, repository writes or automatic merge.
- [Benchmark registry](tools/benchmarks/foundation-regression-suite.json): six reference benchmark contracts, checked by `python scripts/validate-benchmarks.py`.

## External agent protocol

- [External Agent Adapter](library/adapters/external_agent_adapter/): scoped read-only request/response validation with host-injected transport and authorization ([envelope schema](schemas/external-agent-envelope.schema.json)).
- No concrete network client, remote credentials, unrestricted egress or remote write action is bundled.

## Expanded capability catalog

CoreAI now records 200 additional capability areas (numbers **9–208**) across seven groups. This is a reference-only taxonomy and gap analysis, not 200 new runtime components.

- [Expanded capabilities catalog](CATALOG/expanded-capabilities.json): names, operation scope, coverage status and mappings to related enabled components.
- [Capability catalog guide](docs/EXPANDED_CAPABILITY_CATALOG.md): group map, status semantics and update rules.
- [Capability catalog schema](schemas/expanded-capabilities.schema.json): JSON Schema contract.
- Validation: `python scripts/validate-expanded-capabilities.py`.

Initial mapping: **125** records have related foundations (partial coverage only), while **75** have no directly mapped enabled component. The catalog does not promote either group to complete implementation status.

## Unified Platform, Proxy & Metadata Registry

CoreAI now has one navigation and validation entry point for its platform ecosystem, proxy capability catalog and metadata definitions.

- [Integrated ecosystem registry](CATALOG/integrated-ecosystem-registry.json): index linking all four detailed catalog families.
- [Registry guide](docs/ECOSYSTEM_REGISTRY.md): counts, boundaries and update rules.
- [Registry schema](schemas/integrated-ecosystem-registry.schema.json): combined catalog contract.
- Validation: `python scripts/validate-ecosystem-registry.py`.

Inventory: **200 platforms**, **200 proxy types**, **200 AI metadata fields**, and **210 submitted HTML metadata examples** normalized into eight rule groups. These are catalog records, not claims of deployed services or active data collection.

## Platform ecosystem registry

- [Platform registry](CATALOG/platform-registry.json): 200 user-listed platforms across 8 domains, with technology type, lifecycle notes, lineage and CoreAI capability references.
- [Platform ecosystem map](docs/PLATFORM_ECOSYSTEM_MAP.md): distinctions between frameworks, workflow runtimes, cloud platforms, model runtimes, databases, gateways and endpoint platforms.
- [Platform registry schema](schemas/platform-registry.schema.json): validates the 200-entry catalog.

The registry is reference-only. It does not mean these platforms are installed, connected, licensed or integrated into CoreAI.

## Proxy capability catalog

- [Proxy types catalog](CATALOG/proxy-types.json): 200 proxy categories in 7 groups, reconciled against current CoreAI components and configurations.
- [Proxy architecture and security policy](docs/PROXY_ARCHITECTURE.md): runtime boundaries, controls and implementation sequence.
- [Proxy catalog schema](schemas/proxy-types.schema.json): inventory contract.

The catalog is an inventory and gap analysis, not a claim that CoreAI ships or operates 200 proxy services.

## Godot / GDScript helper catalog

- [GDScript module catalog](CATALOG/gdscript-support-modules.json): inventory of 200 proposed Godot-native helpers in 8 groups, with reuse mappings and implementation states.
- [GDScript integration plan](docs/GDSCRIPT_MODULE_ARCHITECTURE.md): runtime boundaries, deduplication rules and implementation order.
- [Catalog schema](schemas/gdscript-support-modules.schema.json): validates the inventory contract.

These entries are **not 200 implemented scripts**. Existing CoreAI components are reused through native adapters; proposed GDScript files are not loaded by the Node.js registry.

## Metadata thống nhất

- [AI Metadata Schema](schemas/ai-metadata.schema.json): hợp đồng metadata namespaced, tùy chọn cho 200 trường AI.
- [AI Metadata Field Registry](CATALOG/ai-metadata-fields.json): từ điển trường, kiểu dữ liệu và phân loại quyền riêng tư.
- [HTML Metadata Policy](docs/HTML_METADATA_POLICY.md): đánh giá 210 ví dụ HTML meta, phân biệt metadata hợp lệ, legacy, placeholder và HTTP security headers.

## Các lớp năng lực

1. **Input:** text preprocessing, intent/entity extraction, document chunking.
2. **Knowledge:** JSON registry/cache, lexical search, knowledge graph và local retrieval.
3. **Memory:** context/task/spatial memory và versioned state persistence.
4. **Reasoning:** utility scoring, objective evaluation và metric-state assessment.
5. **Agent & workflow:** agent registry, HostAgent supervisor, pipeline facade và DAG workflow engine.
6. **Conversation & prompt:** dialogue rules, question templates, prompt contracts và prompt linting.
7. **Validation & output:** evidence/span alignment, dataset checks, response normalization và extraction merge.
8. **Core runtime:** lifecycle, conditions, diagnostics, messaging và Python bridge có kiểm soát.

## Ranh giới các hệ thống gần nhau

- `AgentPipelineOrchestrator` định tuyến intent và chạy stage; `WorkflowGraphEngine` chạy DAG có dependency; `SequenceScheduler` chạy chuỗi tuần tự.
- `EventBus` phát sự kiện; `RequestResponseBus` xử lý request/reply có correlation.
- `PromptLinterCore` chứa logic; `PromptLinterAgent` là facade cho registry.
- `GameContentValidator` chứa quy tắc kiểm tra; `GameContentQAAgent` là agent wrapper.

Chi tiết tại [Architecture overview](docs/COREAI_OVERVIEW.md) và [Duplicate/overlap audit](CATALOG/duplicates.json).

## Kiểm thử và catalog

```bash
npm --prefix library run catalog:build
npm --prefix library test
python -m unittest discover -s library/prompt_engineering/prompt_linter/tests -v
python scripts/validate-platform-config.py configs/platform/ai-platform.example.ini
python scripts/validate-config-bundle.py
python scripts/validate-benchmarks.py
python scripts/validate-contract-schemas.py
```

GitHub Actions kiểm tra JavaScript, Python bridge, Prompt Linter và tính nhất quán của catalog trên mỗi push vào `main`.

## Nguyên tắc

- Registry chỉ quét `library/`; không import mã trong `sources/`.
- Không tự động tải/cài dependency, gọi provider, chạy mã từ xa hoặc ghi dữ liệu ngoài hợp đồng component.
- Không gọi TF-IDF/rule matching/template/heuristics là LLM.
- Component được phát hiện không đồng nghĩa READY; trạng thái phải dựa trên test và CI.
- Giữ source provenance, license và upstream commit cho mọi mã nguồn được lưu.

## DeepSeek official source repositories

CoreAI pins all eight requested DeepSeek repositories as full Git submodules under `sources/deepseek/`. The pinned upstream commits retain the complete tracked Git trees without mixing their code or licensing into the active runtime.

- [DeepSeek source review](docs/DEEPSEEK_SOURCE_REVIEW.md)
- [Submodule import manifest](sources/deepseek/SOURCE_IMPORT.json)
- [Submodule setup and pinned commits](sources/deepseek/README.md)

Clone the complete source archive with `git clone --recurse-submodules https://github.com/thandanh83-sys/CoreAI.git`; existing checkouts can run `git submodule update --init --recursive`.

No DeepSeek model weights are included; the eight Git trees contain source/reference material only. Review each code/model license separately before using model artifacts or third-party assets.

## Nhật ký và tài liệu

- [AI Development Log](docs/AI_DEVELOPMENT_LOG.md)
- [Repository Audit](docs/COREAI_REPOSITORY_AUDIT.md)
- [Architecture Overview](docs/COREAI_OVERVIEW.md)
- [Import Status](docs/IMPORT_STATUS.md)
- [Adding Components](docs/ADDING_COMPONENTS.md)
- [Third-party Notices](docs/THIRD_PARTY_NOTICES.md)
- [Source Archive Index](sources/README.md)
- [OpenAI Source Review](docs/OPENAI_SOURCE_REVIEW.md)
- [DeepSeek Source Review](docs/DEEPSEEK_SOURCE_REVIEW.md)
- [Prompts](prompts/README.md) · [Playbooks](playbooks/README.md) · [Knowledge](knowledge/README.md) · [Experiments](experiments/README.md)

## Google Research, Google Dorks and OSINT source references

Five additional upstream repositories were reviewed and indexed. Their exact source commits, observed licenses, scope boundaries and import decisions are recorded in:

- [Google OSINT and Research Source Review](docs/GOOGLE_OSINT_SOURCE_REVIEW.md)
- [Pinned source metadata index](sources/research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_SOURCE_INDEX.json)
- [Complete recursive tree-index manifest](sources/research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_TREE_INDEX.json)
- [Small-repository tree index](sources/research-source-indexes/GOOGLE_OSINT_SMALL_REPOSITORIES_TREE_INDEX.json)
- [Google Research tree inventory parts](sources/research-source-indexes/GOOGLE_RESEARCH_TREE_INDEX_PART_01.json)–[PART_08](sources/research-source-indexes/GOOGLE_RESEARCH_TREE_INDEX_PART_08.json)

The five pinned repositories now have complete, non-truncated recursive Git tree inventories: 27,074 entries and 1,343,742,606 upstream blob bytes represented by metadata. No source payloads were copied into runtime. Google Research requires project-level selection. SafariBooks includes a WTFPL-2.0 license for its repository code, but this does not grant rights to publisher book content; its unmaintained SSO-cookie book downloader is not imported. See the review for license and privacy boundaries.


## Android source research archive

- [Android Platform Source Review](docs/ANDROID_PLATFORM_SOURCE_REVIEW.md): review of four Android repositories, licenses, exact commits, architecture notes and import boundaries.
- [Source archive index](sources/README.md): two pinned GPL submodules and two metadata-only references.
- Complete recursive Git-tree indexes and source pins: `sources/android-platforms/SOURCE_IMPORT.json` and `sources/android-platforms/research-source-indexes/`.
- The Android source repositories remain reference-only; they do not change the 56 enabled components or five agent manifests.


## Claude Code ecosystem source archive

Four Claude Code-related repositories were reviewed and indexed. Three licensed projects are pinned as separate source submodules; Anthropic's official repository is metadata-only because its checked `LICENSE.md` reserves all rights. See [Claude Code Source Review](docs/CLAUDE_CODE_SOURCE_REVIEW.md), [source manifest](sources/claude-code/SOURCE_IMPORT.json) and [complete tree indexes](sources/claude-code/research-source-indexes/). The combined current-tree inventory is 11,266 entries / 9,201 blobs / 120,264,933 tracked blob bytes. These sources remain reference-only and do not change the 56 enabled components or five agent manifests. Initialize the three submodules with `git submodule update --init --recursive`.
