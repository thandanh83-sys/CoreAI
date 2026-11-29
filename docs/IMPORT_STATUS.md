# Source archive and integration status

## Cách đọc kho nguồn

CoreAI tách **nguồn tham khảo** khỏi **thư viện đang hoạt động**:

- `sources/`: snapshot hoặc bản lưu nguồn để nghiên cứu, đối chiếu và giữ provenance.
- `library/`: các component đã được chuyển hóa sang contract của CoreAI, có manifest và test.
- Không có mã nào trong `sources/` được registry tự động nạp hoặc thực thi.

## Tổng quan snapshot

| Nhóm | Thư mục chức năng | Số tệp lưu | Trạng thái |
|---|---|---:|---|
| NLP, tri thức và truy xuất tiếng Việt | `sources/vietnamese-knowledge-and-retrieval/` | 44 | Snapshot chọn lọc; đã review theo subsystem |
| Đánh giá và kiểm định prompt | `sources/prompt-quality-evaluation/` | 6 | Snapshot chọn lọc; logic deterministic đã được chuyển hóa |
| Kiểm định nội dung game | `sources/game-content-validation/` | 34 | Snapshot chọn lọc; game runtime/assets không thuộc AI runtime |
| Mô phỏng và hành vi agent | `sources/simulation-agent-behavior/` | 22 | Snapshot chọn lọc; Godot/game-specific code chỉ để tham khảo |
| Trích xuất có grounding | `sources/document-extraction-grounding/` | 151 tệp văn bản upstream + metadata | Lưu trữ nguồn upstream; 6 ảnh nhị phân được lập chỉ mục riêng |

Bốn snapshot dự án đầu có tổng **106 tệp chọn lọc**. Kho LangExtract giữ **151 tệp văn bản** và metadata; sáu ảnh nhị phân không được mirror, nhưng có path, SHA và kích thước trong `BINARY_ASSETS_NOT_INCLUDED.json`.

## Provenance và phạm vi

### NLP, tri thức và truy xuất tiếng Việt

- Upstream: [thandanh83-sys/van_hien](https://github.com/thandanh83-sys/van_hien)
- Source commit: `20773fd140206d99466d43082165cb46a99cd0f6`
- Snapshot: 44 tệp từ tree 317 entries / 299 blobs.
- License: không thấy trường license trong metadata đã kiểm tra; quyền tái phân phối chưa được xác minh.
- Đã chuyển hóa: text preprocessing, intent/entity matching, local lexical search, knowledge graph, context memory, request-response messaging, response normalization, evidence validation, dataset checks, question templates, agent pipeline, local knowledge retrieval và diagnostics.
- Các specialist source modules không mặc định là autonomous AI agents: nhiều module chỉ là retrieval, heuristic, template, random selection hoặc mock behavior.
- Chi tiết: [Knowledge Retrieval Source Review](../docs/KNOWLEDGE_RETRIEVAL_SOURCE_REVIEW.md).

### Đánh giá và kiểm định prompt

- Upstream: [thandanh83-sys/Prompt](https://github.com/thandanh83-sys/Prompt)
- Source commit: `b7d73c10b95bd5359ace43fb0f4505da8e114cc5`
- Snapshot: 6 tệp.
- License: chưa thấy license được xác minh trong metadata đã kiểm tra.
- Đã chuyển hóa: rule taxonomy, task classification, report schema validation, evidence checks và deterministic scoring.
- Không mang backend Groq/Supabase hoặc provider call vào runtime. CoreAI chưa tuyên bố tự sinh phần đánh giá/rewrite bằng model.
- Chi tiết: [Prompt Quality Source Review](../docs/PROMPT_QUALITY_SOURCE_REVIEW.md).

### Kiểm định nội dung game

- Upstream: [thandanh83-sys/Plants-vs.-Zombies](https://github.com/thandanh83-sys/Plants-vs.-Zombies)
- Source commit: `712f3f76094d9ad27f3947141a7eac5b6ea0a358`
- Snapshot: 34 tệp được chọn từ cây nguồn 89 tệp.
- License: chưa xác minh từ metadata được kiểm tra.
- Đã chuyển hóa: JSON data hub, content validation, QA agent facade, role catalog, event bus và sequence scheduling.
- Godot gameplay, scene, art/audio và dữ liệu game đầy đủ không phải component AI của CoreAI.
- Chi tiết: [Plants vs. Zombies Source Review](../docs/PLANTS_VS_ZOMBIES_SOURCE_REVIEW.md).

### Mô phỏng và hành vi agent

- Upstream: [thandanh83-sys/Dungeon](https://github.com/thandanh83-sys/Dungeon)
- Source commit: `1beb94974b45d628707259a0e5c1901765f3d729`
- Snapshot: 22 tệp chọn lọc từ Git tree 800 entries.
- License: không tìm thấy LICENSE trong cây nguồn đã rà soát; quyền tái sử dụng/phân phối chưa được xác minh.
- Đã chuyển hóa: needs-driven utility scoring, bounded task memory và một số state/utility primitives.
- Godot runtime, GDScript, game-specific behaviors và binary assets chỉ là nguồn tham khảo.
- Chi tiết: [Dungeon Source Review](../docs/DUNGEON_SOURCE_REVIEW.md).

### Trích xuất có grounding — Google LangExtract

- Upstream: [google/langextract](https://github.com/google/langextract)
- Source commit: `ec15331e72093e5ae7c9fa40c7b508ef2666b824`
- Git tree: 182 entries; 151 tệp văn bản được lưu và kiểm tra SHA; 6 ảnh nhị phân được lập chỉ mục.
- License khai báo upstream: Apache-2.0; giữ LICENSE và provenance gốc.
- Đã chuyển hóa: document chunking, source span alignment, few-shot alignment validation và extraction pass merging.
- Provider adapters, batch/cloud services, URL fetching, visualization và release automation vẫn source-only.
- Chi tiết: [LangExtract Source Review](../docs/LANGEXTRACT_SOURCE_REVIEW.md).

## OpenAI references — reviewed 2026-11-29

| Upstream | Local capability folder | Pinned tree inventory | Local snapshot | Decision |
|---|---|---:|---:|---|
| [openai/symphony](https://github.com/openai/symphony) | `sources/continuous-work-orchestration/` | 132 blobs | 8 files | Dispatch selection adapted; Elixir runner/tracker/workspace remain reference-only |
| [openai/openai-agents-python](https://github.com/openai/openai-agents-python) | `sources/agent-runtime-framework/` | 1,706 blobs | 7 files | Runner/tools/handoffs/guardrails/session/tracing patterns reviewed; Python SDK not loaded by JS runtime |
| [openai/openai-python](https://github.com/openai/openai-python) | `sources/model-api-client-contracts/` | 2,692 blobs | 5 files | Apache-2.0; typed client/Responses/audio patterns; provider-specific transport remains outside core |
| [openai/openai-cookbook](https://github.com/openai/openai-cookbook) | `sources/ai-workflow-reference-library/` | 3,800 blobs | 5 files | Select examples only; notebooks/media/data are not bulk-copied |
| [openai/gpt-oss](https://github.com/openai/gpt-oss) / [Open Models](https://openai.com/open-models/) | `sources/open-weight-model-runtime/` | 160 blobs | 6 files | Inference/Harmony/tool serving references; model weights remain external |
| [openai/openai-fm](https://github.com/openai/openai-fm) | `sources/speech-generation-interface/` | 54 blobs | 5 files | TTS API/UI reference only; Next.js demo is not core runtime |

Full pinned path/blob-SHA/size inventories are in `sources/research-source-indexes/OPENAI_REPOSITORIES_TREE_INDEX.json` and `OPENAI_MODELS_AND_AUDIO_TREE_INDEX.json`. Together they identify six upstream repositories and 8,544 unique tracked blobs. The inventories do not mean every upstream file has been copied locally. See [OpenAI Source Review](OPENAI_SOURCE_REVIEW.md) for subsystem findings and reuse decisions.

## Nguyên tắc giữ, chuyển hóa và loại khỏi runtime

1. Không xóa snapshot chỉ vì chưa tích hợp; nguồn chưa dùng vẫn có giá trị nghiên cứu nếu provenance và license status được ghi rõ.
2. Không đưa source-only code vào runtime chỉ vì nó có tên agent/AI.
3. Chỉ chuyển hóa capability có ranh giới rõ, dependency phù hợp và test độc lập.
4. Không copy provider/network/browser/database side effects vào CoreAI runtime khi chưa có adapter, contract và security review.
5. Không tuyên bố subsystem review là line-by-line audit toàn bộ upstream source.
6. License chưa xác minh đồng nghĩa chưa có kết luận quyền tái phân phối; không tự suy đoán giấy phép.
