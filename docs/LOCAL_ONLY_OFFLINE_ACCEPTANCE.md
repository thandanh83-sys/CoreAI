# OpenMind local-only và nghiệm thu offline

Đây là hợp đồng kiến trúc bắt buộc cho runtime AI của OpenMind.

## Quy tắc runtime

- Chỉ `openmind-om0` từ checkpoint local được đăng ký trong canonical runtime.
- JavaScript gọi `om0_worker.py` bằng pipe JSON-lines riêng tư; không gọi `fetch`, URL,
  model HTTP server hoặc SDK suy luận bên ngoài.
- `openai-compatible-provider.js`, `hybrid-moe-provider.js`, media provider HTTP,
  Anthropic reviewer và các model gateway HTTP đều fail-closed.
- Teacher data chỉ được tạo từ checkpoint OM-0 local, phải có SHA-256 và chờ người
  duyệt trước khi đưa vào corpus.
- Speech, vision, memory và dữ liệu tệp phải dùng asset/binary/model đã cài trên máy.
  Các adapter host không được tự tải model hoặc gửi dữ liệu ra ngoài.
- `tools/fetch_open_training_assets.py --verify-local` chỉ kiểm kê tệp trên đĩa.
  `--models` và `--datasets` bị từ chối; không có tải model/dataset qua Hub/API.
  `--sources` là thao tác Git tùy chọn để lấy source code đã pin, cần Internet và
  không được gọi trong runtime suy luận. Khi đã cài xong, bài nghiệm thu offline
  không chạy `--sources`.

## Kiểm định repository

Từ root repository:

```powershell
node --test library/data_and_model_adapters/model_provider_router/tests/LocalOnlyArchitecture.test.js
python -m unittest discover -s library/foundation_models -p 'test_*.py' -v
```

Kiểm tra riêng native runtime:

```powershell
node --test library/data_and_model_adapters/model_provider_router/tests/*.test.js
python library/foundation_models/openmind_lm.py status --checkpoint artifacts/openmind-om0.pt --device auto
```

`status` chỉ được xem là đạt khi checkpoint tồn tại, đúng schema, đúng tokenizer và
nạp được trọng số. Repository không chứa checkpoint production; đây là điều kiện phải
được xác minh trên từng máy triển khai.

## Bài thử nghiệm khi đã cài tài nguyên

1. Cài checkpoint OM-0, tokenizer và các asset local đã được kiểm tra license.
2. Tắt toàn bộ kết nối Internet của máy.
3. Xóa mọi API key, token model và biến URL model khỏi môi trường.
4. Khởi động lại máy và chạy CLI `ai:status`, `ai:health`, `ai:ask`.
5. Xác nhận hội thoại, memory local, xử lý asset local và việc lưu/khôi phục
   checkpoint vẫn hoạt động.
6. Kiểm tra socket/process log: không có kết nối đến dịch vụ AI bên ngoài và không có
   model HTTP listener được OpenMind khởi động.

Tin tức, thời tiết và dữ liệu website không thể cập nhật khi máy offline hoàn toàn.
Đó là giới hạn dữ liệu hiện tại, không phải lý do để thêm một AI API bắt buộc.

## Điều kiện phát hành

Không đánh dấu release đạt chỉ vì unit test xanh. Cần lưu cùng release: model card,
dataset/provenance card, training report, checkpoint manifest có SHA-256, evaluation và
safety report, cấu hình triển khai, hướng dẫn rollback và bằng chứng của bài thử nghiệm
offline ở trên.
