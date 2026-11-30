# Source archive and integration status

## Cách đọc kho nguồn

OpenMind tách **nguồn tham khảo** khỏi **thư viện đang hoạt động**:

- `sources/`: snapshot hoặc bản lưu nguồn để nghiên cứu, đối chiếu và giữ provenance.
- `library/`: các component đã được chuyển hóa sang contract của OpenMind, có manifest và test.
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
- Không mang backend Groq/Supabase hoặc provider call vào runtime. OpenMind chưa tuyên bố tự sinh phần đánh giá/rewrite bằng model.
- Chi tiết: [Prompt Quality Source Review](../docs/PROMPT_QUALITY_SOURCE_REVIEW.md).

### Kiểm định nội dung game

- Upstream: [thandanh83-sys/Plants-vs.-Zombies](https://github.com/thandanh83-sys/Plants-vs.-Zombies)
- Source commit: `712f3f76094d9ad27f3947141a7eac5b6ea0a358`
- Snapshot: 34 tệp được chọn từ cây nguồn 89 tệp.
- License: chưa xác minh từ metadata được kiểm tra.
- Đã chuyển hóa: JSON data hub, content validation, QA agent facade, role catalog, event bus và sequence scheduling.
- Godot gameplay, scene, art/audio và dữ liệu game đầy đủ không phải component AI của OpenMind.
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

## DeepSeek official source archive — full Git submodules

All eight requested official repositories are pinned under `sources/deepseek/`. The eight recursive upstream trees were non-truncated and contain **28,793 tree entries, 25,131 blobs and 374.005 MB decimal tracked blob content**.

| Repository | Pinned branch | Upstream tree entries | Blobs | License summary |
|---|---|---:|---:|---|
| [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) | `master` | 27,991 | 24,539 | MIT; Not applicable (harness software) |
| [deepseek-ai/DeepSeek-V3](https://github.com/deepseek-ai/DeepSeek-V3) | `main` | 26 | 20 | MIT (LICENSE-CODE); DeepSeek Model License Agreement v1.0 (LICENSE-MODEL) |
| [deepseek-ai/DeepSeek-R1](https://github.com/deepseek-ai/DeepSeek-R1) | `main` | 8 | 5 | MIT (LICENSE; upstream README states the code repository and model weights are MIT-licensed); MIT for DeepSeek-R1 per upstream README; distilled Qwen/Llama variants retain the respective base-model license terms |
| [deepseek-ai/awesome-deepseek-integration](https://github.com/deepseek-ai/awesome-deepseek-integration) | `main` | 478 | 327 | CC0 1.0 Universal (repository catalog contents); Not applicable |
| [deepseek-ai/DeepSeek-Coder](https://github.com/deepseek-ai/DeepSeek-Coder) | `main` | 159 | 126 | MIT (LICENSE-CODE); DeepSeek Model License Agreement v1.0 (LICENSE-MODEL) |
| [deepseek-ai/DeepSeek-OCR](https://github.com/deepseek-ai/DeepSeek-OCR) | `main` | 30 | 24 | MIT (repository LICENSE); Not separately identified in this Git repository; check the linked Hugging Face model card/artifact terms |
| [deepseek-ai/DeepSeek-LLM](https://github.com/deepseek-ai/DeepSeek-LLM) | `main` | 38 | 34 | MIT (LICENSE-CODE); DeepSeek Model License Agreement v1.0 (LICENSE-MODEL) |
| [deepseek-ai/DeepSeek-VL2](https://github.com/deepseek-ai/DeepSeek-VL2) | `main` | 63 | 56 | MIT (LICENSE-CODE); DeepSeek Model License Agreement v1.0 (LICENSE-MODEL) |

Submodule gitlinks and their commit SHA are recorded in `.gitmodules`, `sources/deepseek/SOURCE_IMPORT.json` and `CATALOG/repositories.json`. Run `git submodule update --init --recursive` to materialize the complete tracked source trees.

These are complete Git-tree references at pinned commits, not flattened copies in the OpenMind object database. External model weights, checkpoints, hosted datasets and release assets not tracked in those Git commits are not included. No code was activated or dependencies installed.

See [DeepSeek Source Review](DEEPSEEK_SOURCE_REVIEW.md) for repository-by-repository mappings and license/safety boundaries.

## Nguyên tắc giữ, chuyển hóa và loại khỏi runtime

1. Không xóa snapshot chỉ vì chưa tích hợp; nguồn chưa dùng vẫn có giá trị nghiên cứu nếu provenance và license status được ghi rõ.
2. Không đưa source-only code vào runtime chỉ vì nó có tên agent/AI.
3. Chỉ chuyển hóa capability có ranh giới rõ, dependency phù hợp và test độc lập.
4. Không copy provider/network/browser/database side effects vào OpenMind runtime khi chưa có adapter, contract và security review.
5. Không tuyên bố subsystem review là line-by-line audit toàn bộ upstream source.
6. License chưa xác minh đồng nghĩa chưa có kết luận quyền tái phân phối; không tự suy đoán giấy phép.


## Google Search, OSINT and Google Research — complete tree inventory

All five requested repositories have complete, non-truncated recursive Git tree indexes at their pinned commits: **27,074 entries, 23,635 blobs, 3,439 directories and 1,343,742,606 blob bytes**. The indexes store path/object metadata only; no source file payloads were copied.

| Upstream | Pinned commit | License observed | Tree inventory | Status |
|---|---|---|---:|---|
| [Awesome-Google-Dorks](https://github.com/Tobee1406/Awesome-Google-Dorks) | `54d3e4295e10535863f04a31601bc070c4ef7666` | AGPL-3.0 | 2 entries / 2 blobs | Metadata and full tree index only |
| [SecOps-Google-Dork-Collection](https://github.com/frknaykc/SecOps-Google-Dork-Collection) | `50424f7174909c3ee609b78c25e99e137b56cf01` | 0BSD | 67 entries / 45 blobs | Metadata and full tree index only; CSV query corpus not copied |
| [Google-OSINT](https://github.com/Nervi0z/Google-OSINT) | `73547505d745761430fe82d6742473e0b3a9d98b` | MIT | 16 entries / 11 blobs | Metadata and full tree index only |
| [google-research](https://github.com/google-research/google-research) | `215d34f3e54ac2151a866002fdbe6243a6a04631` | Apache-2.0 source; CC BY 4.0 datasets per README | 26,982 entries / 23,570 blobs | Full tree index; no 1.34 GB code/data mirror |
| [safaribooks](https://github.com/lorenzodifuccia/safaribooks) | `01f4a4e5645c8634f2bfb921b17e818dcad1415b` | WTFPL-2.0 in `LICENSE.md`; applies to repository code, not books | 7 entries / 7 blobs | Tree/provenance only; downloader excluded |

The pinned SecOps README currently reports 16,271 unique dorks; earlier recorded versions reported 16,233 and 16,242. The exact CSV count remains unverified.

Indexes: [source metadata](../sources/research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_SOURCE_INDEX.json), [tree manifest](../sources/research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_TREE_INDEX.json), [small-repository tree index](../sources/research-source-indexes/GOOGLE_OSINT_SMALL_REPOSITORIES_TREE_INDEX.json), and Google Research parts `PART_01`–`PART_08`. See [Google OSINT Source Review](GOOGLE_OSINT_SOURCE_REVIEW.md).

No bulk dork queries, person-targeting workflows, credential searches, browser automation, dependencies, book downloader or runtime components were imported. Dork/OSINT research is restricted to explicitly authorized, privacy-respecting defensive work. The SafariBooks code license does not grant rights to publisher book content; OpenMind will not package or facilitate subscription/access-control circumvention.

## Apple-platform iOS repositories — pinned full-source submodules

The three requested repositories are pinned under `sources/apple-platforms/` and recorded in `CATALOG/repositories.json`:

| Upstream | Branch / commit | Tree entries / blobs | Tracked blob bytes | License / status |
|---|---|---:|---:|---|
| [nextcloud/ios](https://github.com/nextcloud/ios) | `master` / `aa4acf95d2d15acfc386423ff058e2cc10a3ed58` | 1569 / 1195 | 27,873,562 | GPL-3.0-or-later; COPYING.iOS Apple App Store exception; LICENSES and REUSE metadata apply |
| [home-assistant/iOS](https://github.com/home-assistant/iOS) | `main` / `097ab3533c2717004769ec263cb528590a443d8a` | 6364 / 5540 | 343,427,175 | Apache-2.0; AI_POLICY.md prohibits autonomous contributions |
| [duckduckgo/iOS](https://github.com/duckduckgo/iOS) | `main` / `7b3f6010d27a3a69fe92a2ad698543f2e67c8900` | 5318 / 4077 | 52,369,249 | Apache-2.0; archived; README points to duckduckgo/apple-browsers |

Combined current-tree inventory: 13251 entries, 10812 blobs, 423,669,986 tracked blob bytes. All three recursive tree responses were complete (not truncated). Run `git submodule update --init --recursive` to materialize the pinned trees. Submodules preserve upstream commits; they do not flatten upstream source into OpenMind's own Git object database.

- Nextcloud declares GPL-3.0-or-later and an Apple App Store exception in `COPYING.iOS`; preserve its `LICENSES/` and REUSE metadata. No Firebase configuration or credentials were copied.
- Home Assistant declares Apache-2.0. Its upstream `AI_POLICY.md` prohibits autonomous agents from contributing; treat this source as read-only.
- DuckDuckGo declares Apache-2.0, includes `NOTICE`, and is archived. Its README says active development moved to [duckduckgo/apple-browsers](https://github.com/duckduckgo/apple-browsers). Its nested privacy-reference-tests submodule is preserved recursively.

No iOS application is built, signed, run or activated as a OpenMind component by this import. Apple build dependencies, signing identities, Firebase credentials, App Store assets and external package artifacts are not installed or copied. See [Apple Platform Source Review](APPLE_PLATFORM_SOURCE_REVIEW.md).


## Android platform source repositories — reviewed 2026-11-29

| Upstream | Pin | Recursive inventory | License / status |
|---|---|---:|---|
| [open-android/Android](https://github.com/open-android/Android) | `1e785fb7e2c4b6c0b8ce996b74f7c5a3b9bd1572` | 1 entry / 1 blob | No LICENSE found; metadata-only; redistribution rights unverified |
| [hmkcode/Android](https://github.com/hmkcode/Android) | `a301aa4b1b6b684978f15e7528507ac350aea3f2` | 797 entries / 412 blobs | No LICENSE found; metadata-only; redistribution rights unverified |
| [owncloud/android](https://github.com/owncloud/android) | `268c1284e0be4417a4adf01ca4a7785df7e75287` | 2,889 entries / 2,146 blobs | GPL-2.0; pinned submodule, reference-only |
| [bitwarden/android](https://github.com/bitwarden/android) | `2461e3bc9b0f77778ff963bb011d83e59aff8f31` | 4,608 entries / 3,180 blobs | GPL-3.0; pinned submodule, reference-only |

Combined complete recursive inventory: **8,295 entries, 5,739 blobs, 2,556 directories and 76,372,543 tracked blob bytes**. All four GitHub tree responses were non-truncated. Full path/mode/type/SHA/size metadata is stored in `sources/android-platforms/research-source-indexes/`.

The two repositories without a verified license were not copied and are not submodules. ownCloud and Bitwarden remain separate GPL submodules pinned to exact commits; their source is not loaded by the component registry. No Android dependencies, credentials, signing data, app builds or runtime components were added. See [Android Platform Source Review](ANDROID_PLATFORM_SOURCE_REVIEW.md).


## Claude Code ecosystem source repositories — reviewed 2026-11-29

| Upstream | Pin / tree | License | OpenMind handling |
|---|---|---|---|
| [anthropics/claude-code](https://github.com/anthropics/claude-code) | `759cfeab46a8404483fde849b642c5673c673d76` / `55fc5025d178b5e47f26cfbc5b7f7cea19b8bd7e`; 4,780 entries | `LICENSE.md`: all rights reserved; Anthropic Commercial Terms | Metadata and complete tree index only; no source mirror/submodule |
| [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | `ad682a38da4cdbd2076451f595adc7db512a626c` / `95019920579cf3e40ced9d0ba15566ede0442b38`; 4,661 entries | Apache-2.0 root license; nested notices/licenses retained | Pinned shallow submodule; reference-only |
| [shareAI-lab/learn-claude-code](https://github.com/shareAI-lab/learn-claude-code) | `448c75bb596917ad196cc1fb7558f459c5c50fdd` / `43afbdacd7ee2f2241fafc6c6f96f3c1e09b5617`; 517 entries | MIT | Pinned submodule; reference-only |
| [Alishahryar1/free-claude-code](https://github.com/Alishahryar1/free-claude-code) | `e0fdc169e6d07c2e9830572fe2b52950e4ad211e` / `9c1193b412d434858d6bcb0335ef7d225ca0eef2`; 1,308 entries | AGPL-3.0-only | Pinned submodule; reference-only |

Combined pinned/indexed tree: **11,266 entries, 9,201 blobs, 2,065 directories, 7 symlinks and 120,264,933 tracked blob bytes**. These totals describe current upstream Git trees, not downloaded dependency/history sizes or OpenMind runtime code.

- Full review: [Claude Code Source Review](CLAUDE_CODE_SOURCE_REVIEW.md).
- Manifest and complete recursive path/mode/type/SHA/size indexes: `sources/claude-code/SOURCE_IMPORT.json` and `sources/claude-code/research-source-indexes/`.
- Three open-source projects are separate pinned gitlinks; Anthropic's repository is metadata-only because the checked license reserves all rights. No package, credentials, API keys, OAuth tokens, cloud-sync settings or code was activated in OpenMind.
- Claude-Mem's README documents local memory capture, default-on anonymous analytics, screenshot retention and optional cloud sync; inspect these controls before independent evaluation. Free Claude Code's README says provider terms apply; do not treat “free” as authorization to bypass provider access, authentication, quotas or terms.
- Run `git submodule update --init --recursive` to initialize the three pinned submodules. Claude-Mem uses shallow fetch to limit transfer of upstream Git history.
