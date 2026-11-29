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
