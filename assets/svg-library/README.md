# Thư viện SVG dùng chung

Toàn bộ tài nguyên SVG được lưu trực tiếp trong thư mục `assets/svg-library/`. Không chia thư mục con theo tên dự án hoặc nguồn.

## Tệp hiện có

| Tệp | Nội dung |
|---|---|
| `ai-interface-network-symbols.svg` | Bộ biểu tượng giao diện và hình minh họa mạng AI |
| `brand-mark-light.svg` | Dấu hiệu thương hiệu dùng trên nền sáng |
| `brand-mark-dark.svg` | Dấu hiệu thương hiệu dùng trên nền tối |
| `navigation-rating-library-profile-theme-icons.svg` | Biểu tượng điều hướng, đánh giá, thư viện, hồ sơ và giao diện |
| `heritage-home-book-analysis-settings-icons.svg` | Biểu tượng trang chủ, sách, di sản, phân tích và cài đặt |
| `jade-leaf-emblem.svg` | Hình biểu trưng lá ngọc |

## Sử dụng biểu tượng

```html
<svg viewBox="0 0 24 24" aria-hidden="true">
  <use href="assets/svg-library/ai-interface-network-symbols.svg#icon-home"></use>
</svg>
```

## Quy tắc quản lý

1. Lưu mọi SVG trực tiếp trong thư mục này, không tạo thư mục con theo dự án.
2. Đặt tên theo hình ảnh hoặc chức năng thực tế của SVG.
3. Dùng tên chữ thường, dấu gạch ngang và khai báo `viewBox` phù hợp.
4. Ghi nguồn, commit, đường dẫn gốc và tình trạng giấy phép trong `registry.json`.
5. Không xóa thông tin provenance khi di chuyển hoặc đổi tên tệp.
6. Trước khi phân phối tài nguyên có nguồn bên ngoài, kiểm tra giấy phép của nguồn tương ứng.
