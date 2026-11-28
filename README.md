# CoreAI

Kho tập trung các hệ thống AI, agent, prompt và thành phần hành vi được thu thập từ các repository nguồn.

## Nguyên tắc

- Giữ nguyên bản nhập trong `sources/<repository>/` để bảo toàn đường dẫn và ngữ cảnh ban đầu.
- Chưa tự động hợp nhất hoặc viết lại mã nguồn.
- Mỗi module phải được kiểm tra chức năng, phụ thuộc, giấy phép, bảo mật và kiểm thử trước khi đánh dấu READY.
- Các thành phần game behavior được giữ riêng; không mặc định chúng là AI.
- Không sửa hoặc xóa repository nguồn trong quá trình nhập.

## Nguồn

Xem [CATALOG/repositories.json](CATALOG/repositories.json).

## Trạng thái

Đợt nhập ban đầu đã sao chép các module AI/agent/prompt nổi bật từ bốn repository vào `sources/`. Đây là bản lưu nguồn, chưa phải bản tích hợp chạy thống nhất. Xem [CATALOG/modules.json](CATALOG/modules.json) và [docs/IMPORT_STATUS.md](docs/IMPORT_STATUS.md).

## Trạng thái phân loại

- `READY`: đã kiểm thử độc lập và đáp ứng tiêu chí tái sử dụng.
- `NEEDS_ADAPTATION`: cần điều chỉnh để tích hợp.
- `DUPLICATE`: trùng chức năng với module khác.
- `DEPENDENCY_REQUIRED`: thiếu phụ thuộc hoặc runtime.
- `EXPERIMENTAL`: thử nghiệm/chưa ổn định.
- `UNCLASSIFIED`: chưa xác minh đủ chức năng.
- `UNSAFE`: có rủi ro cần cách ly.

Hiện chưa có module nào được tuyên bố READY chỉ dựa trên việc sao chép.
