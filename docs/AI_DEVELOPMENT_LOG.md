# AI Development Log

Nhật ký thay đổi kiến trúc và quyết định kỹ thuật của CoreAI. Ghi nhận những gì đã kiểm tra, thay đổi và còn chưa xác minh; không dùng nhật ký này để tuyên bố công việc chưa chạy test.

## 2026-11-29 — Repository audit and catalog cleanup

### Baseline

- Main trước thay đổi: `64d1e62a0718a3fa817fa0eb99e7a973396f0aa2`.
- Recursive Git tree: 477 tracked files, không bị truncate.
- Có 43 component manifests dưới `library/`; toàn bộ 43 được bật trong catalog phát hiện.
- Có 5 manifest type `agent`.
- `CATALOG/modules.json` có 55 record, trong đó có record source-only, superseded, partially adapted hoặc historical. Không được dùng con số này làm active component count.
- GitHub Actions cho commit baseline kết thúc thành công: [run 46221322187](https://github.com/thandanh83-sys/CoreAI/actions/runs/46221322187).
- Không có pull request mở được tìm thấy trong repository tại thời điểm rà soát.

### Findings

1. `CATALOG/categories.json` và `CATALOG/index.json` còn trỏ tới nhiều ID cũ như `master-orchestrator`, `input-understanding`, `response-generation`, `memory-engine` và `ai-content-studio`, không tương ứng với manifest active hiện tại.
2. `CATALOG/duplicates.json` vẫn ở trạng thái `NOT_AUDITED`, dù nhiều nhóm đã được tách rõ trong code và tài liệu.
3. Ba lớp workflow có phạm vi khác nhau: agent intent/pipeline facade, DAG scheduler và sequential scheduler.
4. Event bus và request-response bus dùng hai messaging pattern khác nhau.
5. Prompt linter core/agent, game validator/QA agent, search/graph/knowledge agent và các memory layers là các tầng phối hợp, không phải duplicate implementation.
6. Không tìm thấy căn cứ để xóa hoặc hợp nhất component active chỉ dựa vào tên gọi.

### Changes in this commit

- Chuẩn hóa README thành trang tổng quan ngắn, có bản đồ repository, inventory và lệnh kiểm thử.
- Thêm architecture overview, mô tả rõ vai trò các lớp và giới hạn kỹ thuật.
- Thêm nhật ký AI để theo dõi các quyết định và baseline.
- Sinh taxonomy/category và search index từ danh sách component enabled, thay các tham chiếu ID cũ bằng ID đang tồn tại.
- Đánh dấu các nhóm tương đồng trong duplicate audit; kết luận hiện tại là không có exact duplicate đủ căn cứ để xóa.
- Giữ nguyên source archives và historical module ledger.

### Local working-tree limitation

GitHub API chỉ cho thấy trạng thái đã commit trên remote. Không có dữ liệu working tree từ máy tính local trong phiên rà soát này, vì vậy không thể xác nhận hoặc sửa những file chỉ tồn tại local mà chưa push/commit. Không có pull request mở và không phát hiện commit pending trên remote branch.

### Validation

- Baseline CI: success.
- CI của commit cleanup `dff969ce6a6a1c9814f672293bc0b1457c934523`: **success**; cả JavaScript và Python jobs đều hoàn tất thành công. [Run 46221944636](https://github.com/thandanh83-sys/CoreAI/actions/runs/46221944636).
- Đây là kết quả CI trên GitHub, không phải kết quả chạy test local trên máy người dùng.


## 2026-11-29 — Functional source taxonomy and repository consistency

### Verified baseline

- Baseline before the refactor: `dcafa58c9d0e424048efa6b5326be17fe3e1e63f`.
- Recursive Git tree: 654 entries, not truncated; 479 tracked files.
- Active library: 43 component manifests, all 43 enabled; 5 agent manifests.
- Source snapshots before the refactor: 106 selected files across four project repositories and 151 text files in the LangExtract archive; six LangExtract binary images were indexed separately.
- Remote branch search showed only `main`. This does not reveal files that exist only in a local, unpushed working tree.
- Baseline CI: [run 46221986510](https://github.com/thandanh83-sys/CoreAI/actions/runs/46221986510), success.

### Repository changes

- Renamed the four selected source snapshots to capability-based directory names:
  - `sources/vietnamese-knowledge-and-retrieval/`
  - `sources/prompt-quality-evaluation/`
  - `sources/game-content-validation/`
  - `sources/simulation-agent-behavior/`
- Renamed the two related source-review documents to capability-based names.
- Added `sources/README.md` and a local README for the prompt-quality snapshot.
- Preserved original upstream repository names, URLs and source commit IDs in `CATALOG/repositories.json`; only local organization names changed.
- Updated provenance paths in component manifests, source registry, dependency map, discovered catalogs and historical module ledger.
- Rewrote `docs/IMPORT_STATUS.md` to distinguish full upstream archives from selected snapshots and to state unverified license status explicitly.
- No source snapshot was deleted.

### Consolidation decision

- No exact duplicate active implementation was established by the current duplicate audit.
- Kept separate workflow layers for intent dispatch, dependency-aware DAG execution and ordered sequence scheduling.
- Kept event pub/sub separate from correlated request/reply.
- Kept prompt-linter core and agent facade separate; likewise game-content validator and QA agent.
- Kept lexical search, graph traversal, structured indexing/cache and local knowledge agent as separate layers.
- Kept conversation, bounded-task, spatial and versioned persistence memory contracts separate.
- No module was deleted based only on similar names or broad domain overlap.

### Validation boundary

- Remote tracked files and catalog references were updated. Local-only uncommitted changes cannot be inspected through the GitHub repository view.
- Existing source reviews are subsystem reviews, not line-by-line audits of every upstream file.
- CI for the refactor commits must be checked separately; baseline CI success is not evidence for these later changes.


### Follow-up validation and correction

- CI run `46222466588` initially failed at `Verify generated component catalogs`: several component manifests still referenced the pre-rename source folders. The JavaScript unit tests and Python tests had already passed in that run.
- Re-scanned all 43 component manifests and updated every remaining local source-path reference. The generated discovery catalogs were already updated to the same functional paths.
- Follow-up CI run [46222583017](https://github.com/thandanh83-sys/CoreAI/actions/runs/46222583017) completed successfully: JavaScript tests, Python tests and generated catalog verification all passed.
- The successful run validates the commit `00767150b3d143257505fd2232056c5105eec77e`; this log-only follow-up is a separate documentation commit.
