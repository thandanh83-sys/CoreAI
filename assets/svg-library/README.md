<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Thư viện SVG dùng chung

<p align="center"><em>Một thư mục phẳng. Một ngôn ngữ hình ảnh. Nhiều giao diện cùng sử dụng.</em></p>

<p align="center">
  <img src="brand-mark-light.svg" width="52" alt="OpenMind" />
  &nbsp;&nbsp;
  <img src="jade-leaf-emblem.svg" width="52" alt="Biểu trưng lá ngọc" />
</p>

Toàn bộ SVG dùng chung của OpenMind nằm trực tiếp trong `assets/svg-library/`. **Không tạo thư mục con theo dự án, sản phẩm hay nguồn nhập.** Tên tệp mô tả nội dung thực tế; provenance được giữ trong [`registry.json`](registry.json).

## Danh mục hiện tại

| Tệp | Vai trò |
|---|---|
| `ai-interface-network-symbols.svg` | Sprite icon giao diện và hình minh họa mạng AI |
| `brand-mark-light.svg` | Dấu hiệu thương hiệu cho favicon/nền sáng |
| `brand-mark-dark.svg` | Dấu hiệu thương hiệu cho favicon/nền tối |
| `navigation-rating-library-profile-theme-icons.svg` | Icon điều hướng, đánh giá, thư viện, hồ sơ và theme |
| `heritage-home-book-analysis-settings-icons.svg` | Icon trang chủ, sách, di sản, phân tích và cài đặt |
| `jade-leaf-emblem.svg` | Biểu trưng lá ngọc |

## Sprite đang được HTML sử dụng

Các symbol được tham chiếu trong `index.html`:

- Điều hướng: `icon-menu`, `icon-home`, `icon-functions`, `icon-arrow-right`.
- Theme: `icon-sun`, `icon-moon`.
- Nhóm chức năng: `icon-agents`, `icon-prompt`, `icon-knowledge`, `icon-model`, `icon-components`, `icon-validation`.
- Hình minh họa chính: `openmind-ai-network`.

Ví dụ:

```html
<svg viewBox="0 0 24 24" aria-hidden="true">
  <use href="assets/svg-library/ai-interface-network-symbols.svg#icon-home"></use>
</svg>
```

## Quy ước đóng góp

1. Đặt SVG mới trực tiếp trong thư mục này; không tạo cây thư mục theo nguồn.
2. Đặt tên chữ thường, dùng dấu gạch ngang và mô tả hình ảnh/chức năng.
3. Với icon tái sử dụng, khai báo `symbol` và `viewBox` rõ ràng; với logo độc lập, dùng `svg` có kích thước phù hợp.
4. Cập nhật `registry.json` với nguồn, commit, đường dẫn gốc và trạng thái license.
5. Không suy đoán license từ việc tệp có thể xem hoặc tải xuống.
6. Kiểm tra đường dẫn trong HTML/CSS/JS sau khi đổi tên.

**Nguyên tắc:** *Một thư viện dùng chung không có nghĩa là xóa dấu vết nguồn gốc.*  
~~Không phân loại thư mục SVG theo Văn Hiến, Prompt hay OpenMind nữa.~~ Nguồn được lưu trong registry, không nằm trong cấu trúc thư mục.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
