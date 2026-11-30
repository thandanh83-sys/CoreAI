# Capability Fusion Lab

Phòng thí nghiệm phát triển nội bộ của OpenMind. Mục tiêu là tạo va chạm có kiểm soát giữa component, agent, bot và các lớp hạ tầng hiện có; không nhập hoặc chạy repository upstream.

## Chạy kiểm tra

```bash
node experiments/capability-fusion-lab/analyze.mjs
node experiments/capability-fusion-lab/candidate-generator.mjs
node --test experiments/capability-fusion-lab/tests/*.test.mjs
```

- `analyze.mjs` kiểm tra tính hợp lệ và điều kiện tham chiếu của ma trận giả thuyết.
- `candidate-generator.mjs` sinh các cặp component cùng loại, cùng miền, khác miền và cặp bot–bot dựa trên `native_composition`.
- Bộ test kiểm tra thuật toán sinh ứng viên và một số tổ hợp tích hợp cục bộ có fixture xác định.
- Không lệnh nào trong phòng thí nghiệm này kích hoạt model, bot, mạng, proxy, thiết bị hoặc external write.

## Tình trạng đầu vào

- **53 giả thuyết tổ hợp** trong `matrix.json`: 31 tổ hợp ban đầu và 22 va chạm ở đợt hai.
- **9 bot blueprint** đã được ánh xạ sang component nội bộ trong `agents/bots/registry.json`.
- Các tên repository ngoài chỉ còn ở trường `research_reference_modules`, có trạng thái `ARCHIVE_ONLY_NOT_RUNTIME`.
- Mỗi bot ghi rõ component nội bộ, agent manifest đã đăng ký (nếu có), khoảng trống năng lực và ranh giới thực thi.
- Với 9 bot, bộ sinh tạo **36 cặp bot–bot** theo quy tắc tổ hợp 9 chọn 2. Đây là ứng viên phân tích, không phải 36 bot đang chạy.

## Các loại va chạm

1. Component cùng `type`: module–module, agent–agent, system–system hoặc adapter–adapter.
2. Component cùng `category`: các thành phần cùng miền cần kiểm tra trùng lặp và bổ trợ.
3. Component khác miền: các cặp miền được khai báo trong `candidate-generator.mjs`, ví dụ agent + memory, agent + knowledge, model adapter + governance, ML + reasoning.
4. Bot + bot: hợp nhất các component nội bộ của hai bot để tìm năng lực bổ sung, xung đột và khoảng trống.
5. Đợt tiếp theo có thể mở rộng sang bot + tool, bot + platform adapter, model + memory, workflow + governance và proxy policy + provider routing sau khi hợp đồng tương ứng được xác minh.

## Ý nghĩa trạng thái

- `READY_FOR_REVIEW`: chỉ đủ điều kiện tham chiếu tĩnh để được xem xét; chưa xác nhận chạy.
- `REFERENCE_OR_ADAPTER_GATED`: còn phụ thuộc source-only hoặc adapter chưa có.
- `BLOCKED_MISSING_COMPONENT`: thiếu component được tham chiếu.
- `BLOCKED_DISABLED_COMPONENT`: có component đang tắt.
- `REQUIRES_CONTRACT_AND_INTEGRATION_TEST`: cặp component mới được sinh; phải bổ sung hợp đồng và kiểm thử tích hợp.
- `BLUEPRINT_PAIR_REQUIRES_BOT_CONTRACT_AND_INTEGRATION_TEST`: cặp bot mới ở mức blueprint; chưa có runtime thực thi.

Tất cả candidate đều có `executed: false` và `promotion_status: NOT_EVALUATED`. Bộ sinh không biến cặp component thành một hệ thống chạy được.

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
  -> Promote the proven composition into library/
  -> Regenerate catalogs and inventory
  -> Repeat
```

Một tổ hợp chỉ được giữ khi cải thiện được đo lường, không tạo lỗi nghiêm trọng mới, giữ provenance, tôn trọng scope/quyền và có thể rollback. Số lượng component, bot hay candidate không phải thước đo sức mạnh.

## Chính sách nguồn

Không thêm upstream repository mới theo mặc định. `sources/` được giữ làm tài liệu tham khảo đóng băng; runtime chỉ sử dụng component nội bộ đã được review. Chỉ xem xét ngoại lệ nguồn mới khi có capability gap cụ thể không thể giải quyết hợp lý bằng code OpenMind hiện có và có quyết định được ghi lại.
