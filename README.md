# CoreAI

**Kho nghiên cứu và thư viện thành phần AI độc lập.** CoreAI phân loại theo năng lực kỹ thuật, giữ mã nguồn tham khảo riêng, và chỉ đưa thành phần đã được chuyển hóa vào runtime sau khi có hợp đồng và kiểm thử.

## Bản đồ repository

| Đường dẫn | Vai trò |
|---|---|
| `library/` | Component/system/agent hoạt động; registry đọc manifest `component.json` |
| `sources/` | Kho nguồn tham khảo được phân loại theo chức năng; không tự động thực thi ([Source index](sources/README.md)) |
| `CATALOG/` | Danh mục component đang phát hiện, agent, taxonomy và lịch sử nghiên cứu |
| `docs/` | Kiến trúc, nhật ký AI, kiểm định nguồn và hướng dẫn |
| `configs/` | Cấu hình/profile phụ trợ |

## Trạng thái hiện tại

- **43 component enabled** được phát hiện từ manifest trong `library/`.
- **5 agent** có type `agent`; system điều phối không bị tính nhầm thành agent.
- **55 mục** trong `CATALOG/modules.json` là ledger lịch sử/nguồn tham khảo, không phải số component đang chạy.
- Không có kết luận rằng các heuristic/rule engine là mô hình LLM hay autonomous reasoning.

## Các lớp năng lực

1. **Input:** text preprocessing, intent/entity extraction, document chunking.
2. **Knowledge:** JSON registry/cache, lexical search, knowledge graph và local retrieval.
3. **Memory:** context/task/spatial memory và versioned state persistence.
4. **Reasoning:** utility scoring, objective evaluation và metric-state assessment.
5. **Agent & workflow:** agent registry, pipeline facade và DAG workflow engine.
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
```

GitHub Actions kiểm tra JavaScript, Python bridge, Prompt Linter và tính nhất quán của catalog trên mỗi push vào `main`.

## Nguyên tắc

- Registry chỉ quét `library/`; không import mã trong `sources/`.
- Không tự động tải/cài dependency, gọi provider, chạy mã từ xa hoặc ghi dữ liệu ngoài hợp đồng component.
- Không gọi TF-IDF/rule matching/template/heuristics là LLM.
- Component được phát hiện không đồng nghĩa READY; trạng thái phải dựa trên test và CI.
- Giữ source provenance, license và upstream commit cho mọi mã nguồn được lưu.

## Nhật ký và tài liệu

- [AI Development Log](docs/AI_DEVELOPMENT_LOG.md)
- [Architecture Overview](docs/COREAI_OVERVIEW.md)
- [Import Status](docs/IMPORT_STATUS.md)
- [Adding Components](docs/ADDING_COMPONENTS.md)
- [Third-party Notices](docs/THIRD_PARTY_NOTICES.md)
- [Source Archive Index](sources/README.md)
