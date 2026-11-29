# Tom Biết Nói Của Tôi

Dự án đang chuyển hướng thành game chăm sóc thú cưng ảo trên mobile, ưu tiên màn hình dọc. Runtime mới được xây bằng Godot 4.2.2 và GDScript.

## Trạng thái hiện tại

Nền tảng đầu tiên tập trung vào mô phỏng và AI hành vi, chưa phụ thuộc hình ảnh nhân vật:

- Trạng thái thú cưng với năm nhu cầu: no bụng, năng lượng, vệ sinh, vui vẻ và gắn bó.
- Utility AI cục bộ chọn nhu cầu/hành vi ưu tiên; không yêu cầu mạng hoặc API AI bên ngoài.
- Agent điều phối mô phỏng, tương tác, thời gian offline và tự động lưu.
- Lưu tiến trình độc lập tại user://pet_companion_save.json.
- Màn hình thử nghiệm dọc 720 × 1280 với các thao tác chăm sóc cơ bản.

Đây là nền tảng hệ thống, chưa phải bản game hoàn chỉnh. Nhân vật, hoạt ảnh, giọng nói, vật phẩm, phòng, mini-game, cửa hàng và tiến hóa chưa được triển khai.

## Chạy dự án

1. Cài Godot 4.2.2.
2. Mở project.godot.
3. Chạy project; màn hình khởi chạy là scenes/pet_home.tscn.

## Kiểm tra

```bash
python tools/validate_project.py
python -m unittest discover -s tests -v
```

GitHub Actions kiểm tra import/script parsing và khởi động headless bằng Godot 4.2.2.

## Kiến trúc

Xem [docs/PET_GAME_ARCHITECTURE.md](docs/PET_GAME_ARCHITECTURE.md) để biết trách nhiệm từng hệ thống và phạm vi AI hành vi.

## Tài nguyên dự án cũ

Các thư mục Assets, data, core, behaviors và công cụ Dungeon hiện được giữ nguyên để tránh xóa nhầm tài nguyên hoặc mất công sức đã đầu tư. Chúng không còn là nội dung gameplay chính và sẽ chỉ được phân loại/tái sử dụng sau khi kiểm tra tương thích và giấy phép.

Repository vẫn mang tên Dungeon ở GitHub; tên sản phẩm trong project đã được đổi riêng.
