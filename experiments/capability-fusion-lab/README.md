# Capability Fusion Lab

Phòng thí nghiệm phát triển nội bộ của OpenMind. Mục tiêu là tạo va chạm có kiểm soát giữa component, agent, bot và các lớp hạ tầng hiện có; không nhập hoặc chạy repository upstream.

## Chạy kiểm tra

```bash
node experiments/capability-fusion-lab/analyze.mjs
node experiments/capability-fusion-lab/candidate-generator.mjs
node --test experiments/capability-fusion-lab/tests/*.test.mjs
```

- `analyze.mjs` kiểm tra tính hợp lệ và điều kiện tham chiếu của ma trận giả thuyết.
- Giả thuyết `grounded-qa-m1-extractive` có một primitive thử nghiệm: truy xuất cục bộ, kiểm SHA-256 nội dung do caller cung cấp, trả câu trích nguyên văn kèm span và từ chối khi độ phủ từ khóa thấp. Đây chưa phải CLI, corpus loader đã pin/xác minh, HostAgent playbook hay semantic fact-checker.
- `candidate-generator.mjs` sinh va chạm cùng loại, cùng miền, khác miền; bot–bot; bot–component; bot–agent; bot–nhóm platform; bot–nhóm proxy; và platform–proxy ở cấp nhóm.
- Bộ test kiểm tra thuật toán sinh giả thuyết, audit tham chiếu và các tổ hợp tích hợp cục bộ có fixture xác định. `native-ensemble.mjs` giữ đường dẫn tương thích và chuyển tiếp đến component chính thức `probability-averaging-ensemble` trong `library/`; implementation và test chuẩn nằm tại component này.
- Không lệnh nào trong phòng thí nghiệm này kích hoạt model, bot, mạng, proxy, thiết bị hoặc external write.

## Tình trạng đầu vào

- **54 giả thuyết tổ hợp** trong `matrix.json`: 31 tổ hợp ban đầu và 22 va chạm ở đợt hai.
- **9 bot blueprint** đã được ánh xạ sang component nội bộ trong `agents/bots/registry.json`.
- Các tên repository ngoài chỉ còn ở trường `research_reference_modules`, có trạng thái `ARCHIVE_ONLY_NOT_RUNTIME`.
- Mỗi bot ghi rõ component nội bộ, agent manifest đã đăng ký (nếu có), khoảng trống năng lực và ranh giới thực thi.
- Bộ sinh tạo **7.402 bản ghi quan hệ**, không phải 7.355 ứng viên có giá trị ngang nhau. Trong đó có **1.833 giả thuyết cần đánh giá**: 1.261 cặp component, 10 cặp agent, 36 cặp bot, 489 phần mở rộng bot–component và 37 phần mở rộng bot–agent. Có thêm **5.465 quan hệ tham chiếu** platform/proxy chỉ phục vụ rà soát metadata, **95 quan hệ đã có trong blueprint** và **9 quan hệ bị chặn** do component tắt. Các nhóm được phân biệt theo trạng thái, không cộng gộp thành ứng viên có thể chạy.
- Mỗi bot có một báo cáo kiểm tra component ID, agent ID, ID trùng lặp và trạng thái bật/tắt. Các tham chiếu component trong platform/proxy catalog cũng được đối chiếu lại với component catalog.
- Platform/proxy được kết hợp ở cấp nhóm phân loại (8 nhóm platform × 7 nhóm proxy), không tạo tích Descartes 200 × 200 mục gây nhiễu và không coi catalog là adapter hoạt động.
- Đây là ứng viên phân tích, không phải các bot, platform adapter hoặc proxy đang chạy.

## Các loại va chạm

1. Component cùng `type`: module–module, agent–agent, system–system hoặc adapter–adapter.
2. Component cùng `category`: các thành phần cùng miền cần kiểm tra trùng lặp và bổ trợ.
3. Component khác miền: các cặp miền được khai báo trong `candidate-generator.mjs`, ví dụ agent + memory, agent + knowledge, model adapter + governance, ML + reasoning.
4. Bot + bot: hợp nhất các component nội bộ của hai bot để tìm năng lực bổ sung, xung đột và khoảng trống.
5. Bot + component/agent: phát hiện component bổ sung, agent có thể phối hợp và phần đã nằm trong blueprint.
6. Bot + platform/proxy group: xác định adapter còn thiếu mà không kích hoạt mạng hoặc dịch vụ.
7. Platform group + proxy group: phân tích nhu cầu hạ tầng và điểm kiểm soát cần thiết trước khi viết adapter.
8. Platform + platform và proxy + proxy: so sánh những mục cùng nhóm trước khi xem xét khả năng liên thông khác nhóm.
9. AI + AI: component chính thức `ProbabilityAveragingEnsemble` ghép `KNearestNeighborsClassifier` và `DecisionTreeClassifier`; kiểm tra xác suất đủ nhãn, hợp lệ, trọng số hữu hạn, giới hạn estimator và fail-closed khi một estimator trả kết quả sai.

## Ý nghĩa trạng thái

- `READY_FOR_REVIEW`: chỉ đủ điều kiện tham chiếu tĩnh để được xem xét; chưa xác nhận chạy.
- `REFERENCE_OR_ADAPTER_GATED`: còn phụ thuộc source-only hoặc adapter chưa có.
- `BLOCKED_MISSING_COMPONENT`: thiếu component được tham chiếu.
- `BLOCKED_DISABLED_COMPONENT`: có component đang tắt.
- `REQUIRES_CONTRACT_AND_INTEGRATION_TEST`: cặp component mới được sinh; phải bổ sung hợp đồng và kiểm thử tích hợp.
- `BLUEPRINT_PAIR_REQUIRES_BOT_CONTRACT_AND_INTEGRATION_TEST`: cặp bot mới ở mức blueprint; chưa có runtime thực thi.

Candidate/hypothesis và reference relation đều có `executed: false` và `promotion_status: NOT_EVALUATED`. Bộ sinh không biến cặp component thành một hệ thống chạy được. Tổ hợp AI×AI KNN + Decision Tree đã được promotion thành component chính thức `probability-averaging-ensemble` sau benchmark 40 holdout synthetic tái lập: 3.225/3.600 dự đoán đúng so với 3.213/3.600 của KNN và 3.176/3.600 của Decision Tree. Mức tăng so với baseline tốt nhất là 0,33 điểm phần trăm; chưa chứng minh ưu thế trên dữ liệu thực hay domain khác.

## Chu trình chọn lọc

```text
Inventory
  -> Generate collisions
  -> Check IDs, dependencies and contracts
  -> Design small composition
  -> Unit / contract / integration tests
  -> Failure injection
  -> Benchmark against baseline
  -> Repair, split, merge or reject
  -> Regression tests
  -> Human review
  -> Promote only measured, contract-tested compositions into library/
  -> Regenerate catalogs and inventory
  -> Repeat
```

Một tổ hợp chỉ được giữ khi cải thiện được đo lường, không tạo lỗi nghiêm trọng mới, giữ provenance, tôn trọng scope/quyền và có thể rollback. Số lượng component, bot hay candidate không phải thước đo sức mạnh.

## Chính sách nguồn

Không thêm upstream repository mới theo mặc định. `sources/` được giữ làm tài liệu tham khảo đóng băng; runtime chỉ sử dụng component nội bộ đã được review. Chỉ xem xét ngoại lệ nguồn mới khi có capability gap cụ thể không thể giải quyết hợp lý bằng code OpenMind hiện có và có quyết định được ghi lại.
