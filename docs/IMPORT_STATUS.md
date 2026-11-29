# Import status

## Snapshot hiện tại

- Nguồn tham khảo: 6 repository.
- Source snapshot trong CoreAI sau lần nhập này: **106 tệp được chọn**, không tính catalog/tài liệu CoreAI.
- Phân bổ đã kiểm tra trực tiếp từ cây Git của CoreAI:
  - `sources/van_hien/`: 44 tệp
  - `sources/Prompt/`: 6 tệp
  - `sources/Plants-vs.-Zombies/`: 34 tệp
  - `sources/Dungeon/`: 22 tệp
- Đây là snapshot tham khảo có chọn lọc, không phải bản mirror đầy đủ. Binary assets, game art/audio và corpus JSON lớn không được sao chép chỉ để tăng số lượng file.
- `sources/` không được component registry quét hoặc thực thi; mã hoạt động đã được viết lại/điều chỉnh trong `library/`.

## van_hien — 44 tệp snapshot; source commit `20773fd140206d99466d43082165cb46a99cd0f6`

- Đã kiểm kê recursive Git tree: 317 entries, 299 blobs, không bị truncate.
- Đã đọc theo cụm subsystem: AI facade/master/core, NLP/input/parser, entity extraction, search, memory, dialogue, literary/contemplative engines, validator, đủ 11 specialist agent modules, DataHub, VDBus, IndexedDB dictionary, PWA/offline và data workflows.
- Snapshot gồm các AI/NLP/agent/source support files ban đầu và thêm `js/search.js`, `js/network/bus.js`, `js/network/dictionary-db.js`, `js/network/index.js`, `js/offline.js`, `sw.js`, `tools/validate_data.py`, `tools/normalize_all.py`, `.github/workflows/validate-data.yml`. `js/audit.js` cũng được bổ sung vào snapshot để giữ nguyên bộ chẩn đoán nguồn; file này không được nạp vào runtime.
- Các phần đã chuyển hóa được ghi ở `docs/VAN_HIEN_SOURCE_REVIEW.md` và catalog.
- Rà soát vòng hai: thêm `DiagnosticRunner` từ pattern kiểm tra độc lập trong `js/audit.js`; mở rộng `EvidenceToneValidator` với trích dẫn Markdown-bold và gợi ý sửa lỗi. IndexedDB, PWA/offline và các script ghi/làm giàu corpus tiếp tục source-only vì phụ thuộc browser, tác dụng phụ hoặc heuristic domain-specific.

## Prompt — 6 tệp snapshot

- `main.py`, `validator.py`, `error_rules.py`, `rules_v38.py`, `requirements.txt`, `tests/test_validator.py`.
- Provider-backed source integrations are not part of the active CoreAI inference path.

## Plants-vs.-Zombies — 34 tệp snapshot

- Đã review theo subsystem AI Content Studio, Godot runtime, game data, assets, docs và CI tại source commit `712f3f76094d9ad27f3947141a7eac5b6ea0a358`.
- Đã tích hợp CachedJsonDataHub, GameContentValidator, GameContentQAAgent, GameContentRoleCatalog, BoundedTaskMemory, EventBus và SequenceScheduler.
- Game gameplay, scene logic và art/audio không được xem là AI library components.

## Dungeon — 22 tệp snapshot

- Source commit đã rà soát: `1beb94974b45d628707259a0e5c1901765f3d729`; recursive tree có 800 entries, gồm 39 GDScript và 126 text/code/documentation/scene candidates.
- Nhóm pet: coordinator, behavior agent, interaction agent, needs, runtime, state, time, home, test và config.
- Core nền: content registry, save system, game manager, campaign manager.
- Behavior tham khảo: enemy, village NPC và portal.
- Công cụ hợp đồng: `tools/dungeon_content_contract.py`.
- Second-pass review không tìm thấy một agent/system tổng quát mới chưa được đại diện trong library. Các phần tái sử dụng đã được chuyển hóa; Godot UI/runtime, game-specific behavior và binary assets vẫn ở source/reference.
- Đã sửa `NeedsDrivenUtilityAgent.applyInteraction`: action hợp lệ vẫn được xác nhận khi metric đã chạm giới hạn; thêm regression test cho trường hợp `changed=[]`.
- Chi tiết: `docs/DUNGEON_SOURCE_REVIEW.md`.

## Google LangExtract — source commit `ec15331e72093e5ae7c9fa40c7b508ef2666b824`

- Recursive Git tree: 182 entries, không bị truncate. Kiểm kê đủ **117 tệp code/config**: 46 runtime package files, 32 tests, 18 workflow/CI/repository automation files, 5 benchmark files, 7 example files, 3 developer scripts, 3 usage-skill examples và 3 root build/config files.
- Phân tích runtime theo các nhóm: extraction/annotation orchestration; chunking/tokenization; source resolver/alignment; data model/serialization; prompt construction/validation; schema/format handling; provider abstraction/routing; visualization; progress/debugging.
- Đã chuyển hóa thành 4 module JavaScript provider-independent: `document-chunker`, `source-span-aligner`, `few-shot-alignment-validator`, `extraction-pass-merger`. Các module có manifest, unit tests và provenance metadata.
- Đã đối chiếu với `entity-extractor`, `evidence-tone-validator`, `agent-contract-builder`, `response-normalizer` và Python runtime adapter. Các module cũ chỉ được mở rộng khi có khoảng trống; không tạo bản sao chức năng.
- Giữ ngoài runtime: Gemini/OpenAI/Ollama adapters, provider registry/factory, batch inference và GCS cache, network URL fetch, interactive HTML visualization, progress UI, benchmark/demo, provider plugin generator và GitHub release/PR workflows. Các phần này либо phụ thuộc dịch vụ/SDK bên ngoài, có tác dụng phụ, hoặc không thuộc lớp năng lực cốt lõi của CoreAI.
- `fetch_urls=True` trong upstream có cảnh báo SSRF; không mang chức năng tải URL vào CoreAI.
- Upstream khai báo Apache-2.0. CoreAI ghi nhận nguồn và commit; phần triển khai mới được viết theo hợp đồng/runtime CoreAI, không mirror nguyên thư viện.
- Chi tiết phân loại: `docs/LANGEXTRACT_SOURCE_REVIEW.md`.

## Phạm vi và giới hạn

- Tổng 106 source snapshot files là con số đã kiểm tra trong cây CoreAI, không phải tổng số file của các upstream repository.
- van_hien có 299 Git blobs ở source commit nêu trên; chỉ 43 tệp chọn lọc được lưu trong CoreAI.
- Giấy phép các nguồn cũ cần được đánh giá riêng theo từng repository; LangExtract khai báo Apache-2.0 tại commit được khảo sát.
- Rà soát subsystem không đồng nghĩa với line-by-line audit mọi file, secret scan toàn diện, hay kiểm thử đầy đủ upstream applications.
- Runtime Node.js của CoreAI chỉ thực thi JavaScript/ESM. Python/GDScript và browser-only IndexedDB/Service Worker được giữ ở source/reference hoặc metadata-only trừ khi có adapter chuyên biệt đã được kiểm định.

## Trạng thái kiểm thử

Các module mới có unit tests và được đưa vào workflow CoreAI. Chỉ đánh dấu tests passed khi GitHub Actions của commit tương ứng kết thúc thành công. Module được phát hiện không đồng nghĩa đã được đánh giá là READY.


## Google ADK TypeScript — focused workflow review

- Reviewed repository `google/adk-js` at commit `a0522e55d450e42082e80b7ce74dcda54eb01351`; recursive tree contains 1,802 entries.
- Tập trung vào workflow graph, node contracts/runner, graph validation, retry, cancellation, bounded parallel workers, session write ordering, context compaction và tool contracts; đây không phải line-by-line audit toàn bộ repository.
- CoreAI đã có AgentPipelineOrchestrator, SequenceScheduler, LifecycleStateMachine, ConditionEngine và EventBus. Khoảng trống còn lại là DAG scheduler có kiểm tra phụ thuộc và điều phối concurrency.
- Đã thêm `workflow-graph-engine`, triển khai độc lập bằng JavaScript; không thêm Gemini/Vertex provider, A2A transport, cloud storage, remote tools hoặc telemetry exporter.
- Chi tiết và giới hạn: `docs/GOOGLE_ADK_JS_SOURCE_REVIEW.md`.


## Full Google LangExtract source archive

- Pinned source commit: `ec15331e72093e5ae7c9fa40c7b508ef2666b824`.
- Complete Git tree inventory: 182 entries / 157 blobs.
- Preserved: 151 original text files under `sources/vendor/google-langextract/`, including the Python package, all tests, benchmarks, examples, skills, scripts, docs, workflows and configuration.
- Indexed but not mirrored: 6 binary image assets. See `sources/vendor/google-langextract/BINARY_ASSETS_NOT_INCLUDED.json`.
- Archive manifest: `sources/vendor/google-langextract/ARCHIVE_MANIFEST.json`.
- This is a source archive, not a runtime dependency. Provider APIs, network fetchers, cloud services, scripts and workflows remain inactive.
