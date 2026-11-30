## 2026-11-30 — Mở rộng nguồn OM1, RAG, coding và speech

### I. Nguồn được ghim
- Thêm BeeAI Framework, Ming, DeepCode, Fun-Audio-Chat, Chatterbox, python-agent-harness, akincenk/agent-harness, OM1, Vi-RAG, DeepRepo và GitPilot MCP.
- Cập nhật Ming và Chatterbox từ metadata-only sang pinned source sau khi xác minh được repository và license của mã nguồn.
- Tổng AI Ecosystem: 48 pinned submodules; 17 metadata-only; 65 dự án đã rà soát.

### II. Nguồn chỉ lưu metadata
- Anemoi và Hermes for OpenCode có repository công khai nhưng không tìm thấy LICENSE ở root; không tạo submodule.
- Các tuyên bố benchmark được ghi đúng phạm vi: Anemoi GAIA theo cấu hình trong paper; DeepCode PaperBench theo từng subset; không dùng như thứ hạng phổ quát.
- Vi-RAG được pin từ repository thực tế tìm thấy, nhưng ghi rõ README trỏ tới owner khác; chưa khẳng định đây là upstream canonical.

### III. Kiến trúc OM1 và ánh xạ OpenMind
- Thêm docs/OM1_ARCHITECTURE_REFERENCE.md mô tả modular runtime, plugin boundary, model-provider adapters, middleware robot và observability.
- Tách đề xuất Mode/Stage/Hook thành lifecycle design cho OpenMind; không khẳng định đây là API OM1 nếu chưa xác minh trong source.
- OM1 upstream đã archived ngày 2026-11-14; lưu làm tài liệu tham khảo MIT, không coi là dependency đang phát triển.

### IV. License, dữ liệu và phạm vi
- Mọi nguồn mới vẫn là RESEARCH_SOURCE_NOT_RUNTIME; không chạy mã nguồn và không tạo component trong library/.
- Không tải model weights/checkpoints, dataset, voice data; không cài dependencies hoặc cấu hình API credentials.
- Không thay đổi HTML, CSS, JavaScript presentation hoặc điều hướng website.

---



## 2026-11-30 — Chuyển từ sưu tầm sang tự tổng hợp và kiểm thử va chạm

- Giữ nguyên nguồn upstream hiện có; không thêm repository AI bên ngoài trong đợt này.
- Mở rộng Capability Fusion Lab từ 24 lên 31 tổ hợp, bao phủ platform request, proxy-profile review, provider contracts, document evidence, entity/graph retrieval, memory provenance và agent/workflow messaging.
- Bổ sung kiểm thử tích hợp cục bộ bằng fixture cho request identity + scope + safety, proxy policy read-only, provider + contract, document offsets + extraction merge và entity + graph + retrieval.
- Sửa kiểm tra lịch sử UnifiedMemory: từ chối self-supersede và event ID trùng lặp trong dữ liệu đã lưu; bổ sung regression tests để dữ liệu lỗi không được chấp nhận như lịch sử hợp lệ.
- CI phát hiện lỗi round-trip giữa KnowledgeGraph.toJSON() và LocalKnowledgeAgent.findRelated(): cạnh không có confidence được xuất thành null nhưng bị constructor từ chối. Sửa addEdge để coi null như trường chưa khai báo và thêm regression test round-trip.
- Các thử nghiệm vẫn không chạy proxy traffic, không gọi model provider thật, không thực thi upstream submodules và không tạo external side effects.
