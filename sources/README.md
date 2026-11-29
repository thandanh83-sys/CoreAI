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
