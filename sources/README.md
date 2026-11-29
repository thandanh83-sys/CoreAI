# Source Archive

Kho lưu trữ nghiên cứu của CoreAI. Tên thư mục phản ánh **năng lực/chức năng được nghiên cứu hoặc chuyển hóa**, không thay thế danh tính upstream.

## Bản đồ nguồn

| Thư mục | Nguồn upstream | Nội dung được giữ | Tình trạng trong CoreAI |
|---|---|---|---|
| `vietnamese-knowledge-and-retrieval/` | [thandanh83-sys/van_hien](https://github.com/thandanh83-sys/van_hien) | NLP tiếng Việt, truy xuất tri thức, hội thoại, memory và data workflows | 44 tệp chọn lọc; nhiều capability đã được chuyển hóa |
| `prompt-quality-evaluation/` | [thandanh83-sys/Prompt](https://github.com/thandanh83-sys/Prompt) | Rule taxonomy, prompt classification, report validation và scoring | 6 tệp; phần deterministic đã được chuyển hóa |
| `game-content-validation/` | [thandanh83-sys/Plants-vs.-Zombies](https://github.com/thandanh83-sys/Plants-vs.-Zombies) | Content schema, validation và game event examples | 34 tệp chọn lọc; game runtime không được kích hoạt |
| `simulation-agent-behavior/` | [thandanh83-sys/Dungeon](https://github.com/thandanh83-sys/Dungeon) | Agent simulation, needs, state, behavior và save/content patterns | 22 tệp chọn lọc; GDScript/Godot chỉ để tham khảo |
| `document-extraction-grounding/` | [google/langextract](https://github.com/google/langextract) | Phân đoạn tài liệu, trích xuất có cấu trúc, căn chỉnh span và grounding theo nguồn | 151 tệp văn bản upstream; Apache-2.0; 6 ảnh được lập chỉ mục riêng |
| `continuous-work-orchestration/` | [openai/symphony](https://github.com/openai/symphony) | Work-item orchestration, workspace isolation, tracker lifecycle và `WORKFLOW.md` | 8 tệp chọn lọc; Apache-2.0; tree index 132 blob |
| `agent-runtime-framework/` | [openai/openai-agents-python](https://github.com/openai/openai-agents-python) | Agent runner, tools, guardrails, sessions, handoffs và tracing | 7 tệp chọn lọc; MIT; tree index 1.706 blob |
| `model-api-client-contracts/` | [openai/openai-python](https://github.com/openai/openai-python) | HTTP client, Responses và audio speech resource contracts | 5 tệp chọn lọc; Apache-2.0; tree index 2.692 blob |
| `ai-workflow-reference-library/` | [openai/openai-cookbook](https://github.com/openai/openai-cookbook) | Agent evaluation, security review, traces, voice và API examples | 5 tệp chọn lọc; MIT; tree index 3.800 blob; không mirror 1GB media/notebooks |
| `open-weight-model-runtime/` | [openai/gpt-oss](https://github.com/openai/gpt-oss) · [Open Models](https://openai.com/open-models/) | Open-weight model inference, Harmony, tool interface và Responses-compatible serving | 6 tệp chọn lọc; Apache-2.0; tree index 160 blob; model weights không lưu trong repo |
| `speech-generation-interface/` | [openai/openai-fm](https://github.com/openai/openai-fm) | Speech API route, voice catalogue và TTS browser UI | 5 tệp chọn lọc; MIT; tree index 54 blob |


## DeepSeek official repositories — pinned full-source submodules

All eight requested DeepSeek repositories are pinned as submodules under `deepseek/`. This preserves each upstream tracked Git tree, original directory structure, binary assets, LICENSE files and commit identity without flattening the projects into one runtime tree.

| Submodule | Upstream repository | Pinned branch/commit | Contents |
|---|---|---|---|
| `sources/deepseek/deepseek-harness` | [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) | `master` / `841f76d3c519` | 24,539 blobs; 178.51 MB |
| `sources/deepseek/DeepSeek-V3` | [deepseek-ai/DeepSeek-V3](https://github.com/deepseek-ai/DeepSeek-V3) | `main` / `9b4e9788e4a3` | 20 blobs; 0.40 MB |
| `sources/deepseek/DeepSeek-R1` | [deepseek-ai/DeepSeek-R1](https://github.com/deepseek-ai/DeepSeek-R1) | `main` / `0cf78561f1d5` | 5 blobs; 2.13 MB |
| `sources/deepseek/awesome-deepseek-integration` | [deepseek-ai/awesome-deepseek-integration](https://github.com/deepseek-ai/awesome-deepseek-integration) | `main` / `172dc8b74a0d` | 327 blobs; 91.59 MB |
| `sources/deepseek/DeepSeek-Coder` | [deepseek-ai/DeepSeek-Coder](https://github.com/deepseek-ai/DeepSeek-Coder) | `main` / `2f9fd85927c6` | 126 blobs; 47.87 MB |
| `sources/deepseek/DeepSeek-OCR` | [deepseek-ai/DeepSeek-OCR](https://github.com/deepseek-ai/DeepSeek-OCR) | `main` / `09eaf526153e` | 24 blobs; 8.98 MB |
| `sources/deepseek/DeepSeek-LLM` | [deepseek-ai/DeepSeek-LLM](https://github.com/deepseek-ai/DeepSeek-LLM) | `main` / `6712a86bfb7d` | 34 blobs; 7.66 MB |
| `sources/deepseek/DeepSeek-VL2` | [deepseek-ai/DeepSeek-VL2](https://github.com/deepseek-ai/DeepSeek-VL2) | `main` / `ef9f91e2b642` | 56 blobs; 36.87 MB |

Use `git clone --recurse-submodules https://github.com/thandanh83-sys/CoreAI.git` or run `git submodule update --init --recursive` in an existing checkout. Exact tree SHA, blob counts, license split and limitations are maintained in [SOURCE_IMPORT.json](deepseek/SOURCE_IMPORT.json) and [DeepSeek Source Review](../docs/DEEPSEEK_SOURCE_REVIEW.md).

Submodules are pinned references. A plain clone without recursive submodule initialization contains the gitlinks but does not download their files. Model weights hosted outside the GitHub repositories are not included.

## Chỉ mục provenance

Thư mục `research-source-indexes/` chứa hai tệp JSON lập chỉ mục recursive Git tree ở các commit đã pin:

- [OPENAI_REPOSITORIES_TREE_INDEX.json](research-source-indexes/OPENAI_REPOSITORIES_TREE_INDEX.json): Symphony, Agents SDK (Python), OpenAI Python SDK và OpenAI Cookbook.
- [OPENAI_MODELS_AND_AUDIO_TREE_INDEX.json](research-source-indexes/OPENAI_MODELS_AND_AUDIO_TREE_INDEX.json): gpt-oss và OpenAI.fm.

Hai chỉ mục ghi đường dẫn upstream, commit/tree SHA, blob SHA và kích thước file cho sáu repository. Đây là dữ liệu provenance/navigation, không có nghĩa toàn bộ nội dung upstream đã được mirror hoặc review line-by-line. Giấy phép của `openai/openai-python` là **Apache-2.0**, được giữ trong snapshot tại `model-api-client-contracts/LICENSE` và trong [Third-party Notices](../docs/THIRD_PARTY_NOTICES.md).

## Quy tắc lưu trữ

- Tên thư mục là tên chức năng nội bộ; trường `repository`, URL và commit trong `CATALOG/repositories.json` mới là provenance upstream.
- Snapshot chọn lọc không được gọi là mirror đầy đủ.
- License chưa xác minh phải được giữ nguyên trạng thái chưa xác minh; không tự suy đoán quyền phân phối.
- Source archive không được registry quét, import hay thực thi.
- Component hoạt động phải nằm trong `library/`, có manifest, contract, test và provenance.
- Nguồn chưa tích hợp vẫn được giữ nếu có giá trị nghiên cứu; ghi rõ lý do source-only trong `docs/IMPORT_STATUS.md`.

Xem [Import Status](../docs/IMPORT_STATUS.md), [Third-party Notices](../docs/THIRD_PARTY_NOTICES.md) và các source-review reports trong `docs/`.


## Google Search, OSINT and Google Research — complete tree indexes

Five upstream repositories were inspected at pinned commits. Full recursive tree metadata is indexed: 27,074 entries (23,635 blobs, 3,439 directories; 1,343,742,606 blob bytes). The inventories contain paths and Git object metadata, not copied source payloads.

- [Source metadata and license index](research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_SOURCE_INDEX.json)
- [Tree index manifest](research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_TREE_INDEX.json)
- [Small repositories: complete tree index](research-source-indexes/GOOGLE_OSINT_SMALL_REPOSITORIES_TREE_INDEX.json)
- [Google Research tree index part 01](research-source-indexes/GOOGLE_RESEARCH_TREE_INDEX_PART_01.json) through `PART_08.json`
- [Detailed source review](../docs/GOOGLE_OSINT_SOURCE_REVIEW.md)

| Upstream | Tree inventory | License / handling |
|---|---:|---|
| [Awesome-Google-Dorks](https://github.com/Tobee1406/Awesome-Google-Dorks) | 2 entries | AGPL-3.0; no query payloads copied |
| [SecOps-Google-Dork-Collection](https://github.com/frknaykc/SecOps-Google-Dork-Collection) | 67 entries | 0BSD; no bulk dork CSVs copied |
| [Google-OSINT](https://github.com/Nervi0z/Google-OSINT) | 16 entries | MIT; no person-targeting workflow copied |
| [google-research](https://github.com/google-research/google-research) | 26,982 entries | Apache-2.0 source / CC BY 4.0 datasets per README; metadata only, project-by-project review required |
| [safaribooks](https://github.com/lorenzodifuccia/safaribooks) | 7 entries | WTFPL-2.0 applies to repository code; downloader not imported and publisher book rights are separate |

No upstream file payloads, dependencies, query automation, person lookup or book downloader were added to CoreAI runtime. Dork/OSINT research remains limited to authorized, privacy-respecting defensive work.

## Apple-platform iOS applications — pinned full-source submodules

Three requested iOS repositories are preserved as full-source Git submodules under `sources/apple-platforms/`, pinned to the exact upstream default-branch commits inspected on 2026-11-29. Recursive tree inventories are stored alongside the source manifest; no upstream source files are flattened into CoreAI's runtime.

| Upstream | Branch / pinned commit | Tree entries | Blobs | Tracked blob bytes | License / status |
|---|---|---:|---:|---:|---|
| [nextcloud/ios](https://github.com/nextcloud/ios) | `master` / `aa4acf95d2d1` | 1,569 | 1,195 | 27,873,562 | GPL-3.0-or-later; COPYING.iOS Apple App Store exception; LICENSES and REUSE metadata apply |
| [home-assistant/iOS](https://github.com/home-assistant/iOS) | `main` / `097ab3533c27` | 6,364 | 5,540 | 343,427,175 | Apache-2.0; AI_POLICY.md prohibits autonomous contributions |
| [duckduckgo/iOS](https://github.com/duckduckgo/iOS) | `main` / `7b3f6010d27a` | 5,318 | 4,077 | 52,369,249 | Apache-2.0; archived; README points to duckduckgo/apple-browsers |

Combined pinned tree: **13,251 entries, 10,812 blobs, 2,438 directories, 423,669,986 tracked blob bytes**. These counts describe the current Git trees, not complete Git histories, external package dependencies or release artifacts.

Initialize the complete upstream working trees with `git submodule update --init --recursive`. See [Apple Platform Source Review](../docs/APPLE_PLATFORM_SOURCE_REVIEW.md) and `apple-platforms/SOURCE_IMPORT.json` for exact tree hashes, index files, license notes, archived status and limitations. Home Assistant's upstream AI policy prohibits autonomous contributions; its source is read-only research material. DuckDuckGo's archived repository points to `duckduckgo/apple-browsers` as its successor; the requested archived repository was retained rather than silently replaced.


## Android platform repositories — reviewed 2026-11-29

| Upstream | Source path | Pin / inventory | License | Decision |
|---|---|---|---|---|
| [open-android/Android](https://github.com/open-android/Android) | `research-source-indexes/OPEN_ANDROID_ANDROID_TREE_INDEX.json` | `master` / `1e785fb7e2c4`; 1 entry | No license found; rights unverified | Metadata-only |
| [hmkcode/Android](https://github.com/hmkcode/Android) | `research-source-indexes/HMKCODE_ANDROID_TREE_INDEX.json` | `master` / `a301aa4b1b6b`; 797 entries | No license found; rights unverified | Metadata-only |
| [owncloud/android](https://github.com/owncloud/android) | `owncloud-android/` | `master` / `268c1284e0be`; 2,889 entries | GPL-2.0 | Pinned submodule; reference-only |
| [bitwarden/android](https://github.com/bitwarden/android) | `bitwarden-android/` | `main` / `2461e3bc9b0f`; 4,608 entries | GPL-3.0 | Pinned submodule; reference-only |

Combined complete upstream tree: **8,295 entries, 5,739 blobs and 76,372,543 tracked blob bytes**. The two unlicensed repositories are not copied or added as submodules. The two GPL repositories remain separate pinned submodules; no source is activated by CoreAI.

See [Android Platform Source Review](../docs/ANDROID_PLATFORM_SOURCE_REVIEW.md) and `android-platforms/SOURCE_IMPORT.json` for provenance, exact tree identities, index files and limitations. Run `git submodule update --init --recursive` to materialize the two pinned submodules.


## Claude Code ecosystem — reviewed 2026-11-29

Four requested repositories were inspected with complete recursive Git tree indexes: **11,266 entries, 9,201 blobs, 2,065 directories, 7 symlinks and 120,264,933 tracked blob bytes**. Three licensed repositories are pinned as separate submodules; the official Anthropic repository is metadata-only because its `LICENSE.md` reserves all rights and refers to Anthropic Commercial Terms of Service.

| Upstream | Branch / commit | Entries | Blobs | Tracked blob bytes | License / decision |
|---|---|---:|---:|---:|---|
| [anthropics/claude-code](https://github.com/anthropics/claude-code) | `main` / `759cfeab46a8` | 4,780 | 3,426 | 16,220,590 | LICENSE.md: all rights reserved; use subject to Anthropic Commercial Terms of Service; no open-source license identified.; metadata only |
| [thedotmack/claude-mem](https://github.com/thedotmack/claude-mem) | `main` / `ad682a38da4c` | 4,661 | 4,145 | 84,927,052 | Apache-2.0 root LICENSE; nested NOTICE/LICENSE files remain in the upstream tree.; pinned reference submodule |
| [shareAI-lab/learn-claude-code](https://github.com/shareAI-lab/learn-claude-code) | `main` / `448c75bb5969` | 517 | 417 | 4,490,931 | MIT root LICENSE.; pinned reference submodule |
| [Alishahryar1/free-claude-code](https://github.com/Alishahryar1/free-claude-code) | `main` / `e0fdc169e6d0` | 1,308 | 1,213 | 14,626,360 | AGPL-3.0-only root LICENSE; independent project, README disclaims Anthropic affiliation.; pinned reference submodule |

- [Claude Code ecosystem source review](../docs/CLAUDE_CODE_SOURCE_REVIEW.md)
- [Source import manifest](claude-code/SOURCE_IMPORT.json)
- Complete tree indexes: [official Claude Code](claude-code/research-source-indexes/ANTHROPICS_CLAUDE_CODE_TREE_INDEX.json), [Claude-Mem](claude-code/research-source-indexes/CLAUDE_MEM_TREE_INDEX.json), [Learn Claude Code](claude-code/research-source-indexes/LEARN_CLAUDE_CODE_TREE_INDEX.json), [Free Claude Code](claude-code/research-source-indexes/FREE_CLAUDE_CODE_TREE_INDEX.json).

Initialize the three pinned source submodules with `git submodule update --init --recursive`. Claude-Mem is configured for shallow fetch because GitHub reports a repository size of 982,232 KiB; the indexed current tree is 84,927,052 tracked blob bytes. These source projects remain outside `library/` and are not runtime dependencies. Preserve upstream licenses/notices, review Claude-Mem's capture/telemetry/cloud-sync settings before separate evaluation, and recheck AGPL-3.0-only obligations before modifying or deploying Free Claude Code.
