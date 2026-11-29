# OpenMind SVG Library

Kho SVG dùng chung cho **Văn Hiến**, **Prompt** và **OpenMind**. Tài nguyên được phân loại theo nguồn, mục đích và khả năng tái sử dụng.

## Cấu trúc

- `shared/sprite.svg`: biểu tượng dùng chung qua SVG `<use>`.
- `van-hien/`: favicon và nhóm biểu tượng được trích xuất từ giao diện Văn Hiến.
- `prompt/menu-home-rating-library-profile-theme.svg`: nhóm biểu tượng menu, trang chủ, đánh giá, thư viện, hồ sơ và theme của Prompt.
- `openmind/`: dấu hiệu thương hiệu sáng/tối của OpenMind.

## Cách dùng sprite

```html
<svg viewBox="0 0 24 24" aria-hidden="true">
  <use href="assets/svg-library/shared/sprite.svg#icon-home"></use>
</svg>
```

## Quy tắc thêm SVG mới

1. Lưu file vào thư mục dự án nguồn phù hợp; không trộn asset của các dự án.
2. Dùng tên chữ thường, dấu gạch ngang và `viewBox` rõ ràng.
3. Không nhúng font, raster image hoặc data URL trong SVG.
4. Ghi source repository, commit, đường dẫn gốc và tình trạng giấy phép trong `registry.json`.
5. Chỉ đưa biểu tượng vào sprite dùng chung khi có nhu cầu tái sử dụng.
6. Không ghi đè tài nguyên gốc; tạo biến thể mới và ghi lại quan hệ với bản gốc.

Các SVG trích từ repository nguồn được giữ kèm thông tin provenance. Kiểm tra giấy phép tương ứng trước khi phân phối ra ngoài các repository này.
