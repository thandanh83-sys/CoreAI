# Source Archive

**Nguồn tham khảo không phải runtime.** Thư mục này lưu upstream repository, snapshot chọn lọc, submodule và metadata tree index để nghiên cứu, đối chiếu và giữ provenance. Component hoạt động phải được chuyển hóa, review và đặt trong **library/**.

Tên thư mục ở đây thường mô tả năng lực đang nghiên cứu; nó không thay thế tên repository gốc. URL, commit, license và quyết định nhập phải được đối chiếu với manifest hoặc source review tương ứng.

## Bản đồ nguồn

| Đường dẫn | Upstream / chủ đề | Phạm vi giữ lại | Cách xử lý trong CoreAI |
|---|---|---|---|
| **vietnamese-knowledge-and-retrieval/** | van_hien | NLP tiếng Việt, retrieval, hội thoại, memory và data workflow | Snapshot chọn lọc; một số logic đã chuyển hóa |
| **prompt-quality-evaluation/** | Prompt | Prompt classification, rubric, error taxonomy và scoring | Snapshot tham khảo; phần deterministic nằm trong library |
| **game-content-validation/** | Plants-vs.-Zombies | Game content schema, validation và event pattern | Snapshot chọn lọc; game runtime không được bật |
| **simulation-agent-behavior/** | Dungeon | Utility AI, state, behavior, save và content pattern | Snapshot chọn lọc; Godot/GDScript chỉ là nguồn nghiên cứu |
| **document-extraction-grounding/** | google/langextract | Document extraction, source span và grounding | Upstream snapshot có license Apache-2.0 |
| **continuous-work-orchestration/** | openai/symphony | Work-item orchestration, workspace và tracker lifecycle | Snapshot chọn lọc; tham khảo kiến trúc |
| **agent-runtime-framework/** | openai/openai-agents-python | Agent runner, tools, guardrails, session, handoff và tracing | Snapshot chọn lọc; MIT |
| **model-api-client-contracts/** | openai/openai-python | HTTP client, Responses và audio resource contract | Snapshot chọn lọc; Apache-2.0 |
| **ai-workflow-reference-library/** | openai/openai-cookbook | Evaluation, security review, trace, voice và API example | Snapshot chọn lọc; MIT; không mirror media/notebook nặng |
| **open-weight-model-runtime/** | openai/gpt-oss | Open-weight inference, Harmony và tool interface | Snapshot chọn lọc; không chứa model weights |
| **speech-generation-interface/** | openai/openai-fm | Speech route, voice catalog và TTS browser UI | Snapshot chọn lọc; MIT |

## Các nhóm submodule được pin

Những nhóm dưới đây giữ upstream dưới dạng Git submodule độc lập. Clone repository chính không đồng nghĩa các thư mục con đã được tải về.

- **DeepSeek — 8 repositories:** xem [DeepSeek Source Review](../docs/DEEPSEEK_SOURCE_REVIEW.md) và [SOURCE_IMPORT.json](deepseek/SOURCE_IMPORT.json).
- **Apple iOS — 3 repositories:** Nextcloud, Home Assistant và DuckDuckGo; xem [Apple Platform Source Review](../docs/APPLE_PLATFORM_SOURCE_REVIEW.md) và [manifest](apple-platforms/SOURCE_IMPORT.json).
- **Android — 2 repositories có license xác minh:** ownCloud và Bitwarden; hai nguồn không có license xác minh chỉ được giữ metadata/index. Xem [Android Platform Source Review](../docs/ANDROID_PLATFORM_SOURCE_REVIEW.md).
- **Claude Code ecosystem — 3 submodules và 1 metadata-only source:** Claude-Mem, Learn Claude Code và Free Claude Code được pin riêng; repository chính thức Anthropic chỉ có metadata do điều kiện license. Xem [Claude Code Source Review](../docs/CLAUDE_CODE_SOURCE_REVIEW.md).

Khởi tạo các submodule bằng **git submodule update --init --recursive**. Khi clone mới, dùng **git clone --recurse-submodules**.

## Chỉ mục OSINT và nghiên cứu Google

Năm upstream repository được lập recursive tree index; inventory gồm 27.074 entries, trong đó có 23.635 blobs. Các chỉ mục lưu path, object type, SHA và kích thước, không phải payload source được sao chép.

- [Source metadata và license index](research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_SOURCE_INDEX.json).
- [Tree index manifest](research-source-indexes/GOOGLE_OSINT_AND_RESEARCH_TREE_INDEX.json).
- [Google Research tree index parts](research-source-indexes/GOOGLE_RESEARCH_TREE_INDEX_PART_01.json) đến PART_08.
- [Google OSINT Source Review](../docs/GOOGLE_OSINT_SOURCE_REVIEW.md).

Không đưa bulk dork corpus, credential-search automation, person-targeting workflow hay book downloader vào runtime. License của code trong một repository không tự cấp quyền với sách, dataset hoặc nội dung bên thứ ba mà repository đó tham chiếu.

## Quy tắc provenance

1. Ghi upstream repository, URL và exact commit đã kiểm tra.
2. Giữ nguyên license, NOTICE và điều kiện riêng của từng upstream.
3. Không gọi snapshot chọn lọc là mirror đầy đủ.
4. License chưa xác minh phải được ghi là chưa xác minh; không tự suy đoán quyền phân phối.
5. Không import hoặc thực thi mã trong source archive.
6. Mỗi phần chuyển hóa sang library phải có review, contract, test và mapping về nguồn.

Xem thêm [Import Status](../docs/IMPORT_STATUS.md), [Third-party Notices](../docs/THIRD_PARTY_NOTICES.md) và các source review trong docs/.

**Giữ nguồn gốc không phải thủ tục giấy tờ. Đó là cách một dự án biết mình đang đứng trên vai ai — và được phép đi xa đến đâu.**