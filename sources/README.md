<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Kho tư liệu nguồn

<p align="center"><em>Giữ bản gốc, dấu vết và giấy phép — không biến snapshot thành runtime.</em></p>

**Nguồn tham khảo không phải runtime.** Thư mục này giữ upstream repository, snapshot chọn lọc, submodule và metadata tree index để nghiên cứu/đối chiếu. Component hoạt động phải được chuyển hóa, review và đặt trong [`library/`](../library/README.md).

Tên thư mục thường mô tả năng lực đang nghiên cứu; nó không thay thế identity của repository gốc. URL, commit, license và quyết định import phải được đối chiếu với manifest hoặc source review tương ứng.

## Bản đồ nguồn được lưu

| Đường dẫn | Nguồn / chủ đề | Phạm vi nghiên cứu |
|---|---|---|
| `vietnamese-knowledge-and-retrieval/` | Văn Hiến — NLP tiếng Việt, retrieval và tri thức | Snapshot tham khảo; giữ identity nguồn |
| `prompt-quality-evaluation/` | Prompt — phân loại, rubric, error taxonomy | Snapshot chọn lọc; logic xác định được chuyển hóa vào library |
| `game-content-validation/` | Vạn Giới Linh Viên | Game content, schema và validation |
| `simulation-agent-behavior/` | Dungeon / mô phỏng agent | Utility AI, state, behavior và save pattern |
| `document-extraction-grounding/` | Google LangExtract | Document extraction, source span và grounding |
| `continuous-work-orchestration/` | OpenAI Symphony | Work-item orchestration và lifecycle |
| `agent-runtime-framework/` | OpenAI Agents SDK for Python | Agent runner, tools, guardrails, session và tracing |
| `model-api-client-contracts/` | OpenAI Python SDK | HTTP client và API resource contract |
| `ai-workflow-reference-library/` | OpenAI Cookbook | Evaluation, security review, trace và API examples |
| `open-weight-model-runtime/` | OpenAI gpt-oss | Open-weight inference và tool interface |
| `speech-generation-interface/` | OpenAI.fm | Speech route, voice catalog và TTS UI |
| `deepseek/` | DeepSeek repositories | Submodule được pin và inventory nguồn |
| `ai-ecosystem/` | 37 nguồn AI upstream: orchestration, multimodal, RAG, code, speech và agent harness | 37 submodule pin commit; 4 nguồn chờ xác minh license; 13 mục metadata/reference-only. Xem [AI Ecosystem Source Review](../docs/AI_ECOSYSTEM_SOURCE_REVIEW.md) |

## Nghiên cứu các trường phái AI

Các source reference cho classical machine learning, reinforcement learning, transformer pipelines, stateful agent graphs và modular RAG được ghi tại [AI Methods Research](ai-methods-research/README.md). Đây là metadata/source map; không phải mirror đầy đủ và không được runtime import.

## Các nhóm submodule

- **AI Ecosystem:** 37 repository upstream được pin trong `ai-ecosystem/`; có thêm 4 nguồn chờ xác minh license và 13 mục metadata/reference-only. Xem [AI Ecosystem Source Review](../docs/AI_ECOSYSTEM_SOURCE_REVIEW.md) và manifest trong `ai-ecosystem/SOURCE_IMPORT.json`.
- **DeepSeek:** 8 repository; xem [DeepSeek Source Review](../docs/DEEPSEEK_SOURCE_REVIEW.md) và manifest trong `deepseek/`.
- **Apple iOS:** Nextcloud, Home Assistant và DuckDuckGo; xem [Apple Platform Source Review](../docs/APPLE_PLATFORM_SOURCE_REVIEW.md).
- **Android:** ownCloud và Bitwarden là hai nguồn có license đã xác minh trong lần review; xem [Android Platform Source Review](../docs/ANDROID_PLATFORM_SOURCE_REVIEW.md).
- **Claude Code ecosystem:** Claude-Mem, Learn Claude Code và Free Claude Code được pin riêng; repository không đáp ứng điều kiện license chỉ giữ metadata. Xem [Claude Code Source Review](../docs/CLAUDE_CODE_SOURCE_REVIEW.md).

Clone kèm submodule:

```bash
git clone --recurse-submodules https://github.com/thandanh83-sys/OpenMind.git
```

Với checkout đã có:

```bash
git submodule update --init --recursive
```

## Chỉ mục nghiên cứu

Một số nguồn được giữ dưới dạng recursive tree index gồm path, object type, SHA và kích thước; index metadata **không đồng nghĩa payload của mọi file đã được sao chép**. Tham khảo [Google OSINT and Research Source Review](../docs/GOOGLE_OSINT_SOURCE_REVIEW.md) cùng manifest trong `research-source-indexes/`.

Không chuyển corpus nhạy cảm, credential-search workflow hay dữ liệu không rõ quyền sử dụng vào runtime.

## Quy tắc provenance

1. Ghi upstream URL và exact commit đã kiểm tra.
2. Giữ nguyên LICENSE, NOTICE và điều kiện riêng của upstream.
3. Không gọi snapshot chọn lọc là mirror đầy đủ.
4. License chưa xác minh phải ghi rõ là chưa xác minh.
5. Không import hay thực thi code trong kho nguồn.
6. Phần chuyển hóa sang library cần review, contract, test và mapping ngược về nguồn.

*Giữ nguồn gốc không phải thủ tục giấy tờ; đó là cách OpenMind biết mình đang đứng trên vai ai và được phép đi xa đến đâu.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>


## AI Ecosystem — expanded source collection

The AI Ecosystem now contains **48 pinned upstream submodules**. See [the AI Ecosystem source index](ai-ecosystem/README.md), [the exact import manifest](ai-ecosystem/SOURCE_IMPORT.json) and [the source review](../docs/AI_ECOSYSTEM_SOURCE_REVIEW.md). Robotics architecture research is recorded separately from general model and agent runtime sources. Metadata-only projects are not cloned when licensing or canonical ownership is unresolved.
