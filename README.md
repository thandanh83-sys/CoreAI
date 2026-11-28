# CoreAI — AI Component Library

Kho thành phần AI được phân loại theo **chức năng kỹ thuật**, không theo tên dự án cung cấp mã nguồn.

## Cách tổ chức

- library/: các nhóm chức năng chuẩn để tìm, phân loại và phát triển module.
- sources/: bản sao nguyên gốc của mã nguồn đã nhập; giữ đường dẫn và nội dung để đối chiếu.
- CATALOG/: danh mục module, phân loại, từ khóa tìm kiếm, nguồn gốc và phụ thuộc.
- docs/: kiến trúc, quy tắc phân loại và tình trạng kiểm định.

## Tìm module

1. Tra CATALOG/index.json theo từ khóa hoặc tên chức năng.
2. Mở bản ghi tương ứng trong CATALOG/modules.json.
3. Đọc library_path để biết nhóm chức năng.
4. Dùng source_paths để mở mã nguồn nguyên bản trong sources/.

## Nguyên tắc

- Tên dự án nguồn chỉ được lưu trong metadata provenance; không dùng làm tên nhóm thư viện.
- Module có cùng nhiệm vụ được gom theo năng lực; module khác nhiệm vụ không bị gộp chỉ vì cùng dự án.
- Không đánh dấu READY nếu chưa kiểm tra phụ thuộc, API, bảo mật và test.
- Không tự động xem mọi file có chữ agent hoặc behavior là AI tổng quát.
- Chưa hợp nhất code đa ngôn ngữ. Mã nguồn ban đầu được giữ nguyên trong sources/.

## Trạng thái

Đã tạo lớp phân loại chức năng ban đầu và danh mục tìm kiếm. Các đường dẫn trong library/ hiện là vùng phân loại; code gốc vẫn nằm trong sources/ để bảo toàn provenance. Chưa có module nào được xác nhận READY.

Xem library/README.md, CATALOG/modules.json, CATALOG/categories.json và docs/LIBRARY_ARCHITECTURE.md.
