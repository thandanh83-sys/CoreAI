# Kiến trúc nền tảng — Bạn Thú Cưng Của Tôi

## Mục tiêu
Chuyển runtime chính thành game chăm sóc thú cưng mobile màn hình dọc. Giai đoạn nền tảng không phụ thuộc sprite, atlas, âm thanh hoặc dịch vụ AI bên ngoài.

## Quy tắc kỹ thuật
- Engine hiện tại: Godot 4.2.2, GDScript.
- Viewport dọc 720 × 1280; thiết bị thực tế có thể scale theo tỉ lệ màn hình.
- AI hiện tại là utility AI cục bộ, xác định và có thể kiểm thử; không gọi API đám mây, không cần mạng.
- Mọi nhu cầu nằm trong khoảng 0–100; giá trị càng cao càng tốt.
- Offline progression tối đa 8 giờ, với tốc độ hao hụt giảm để tránh phạt người chơi quá mức.
- Save độc lập tại user://pet_companion_save.json; dữ liệu dungeon cũ không bị đọc hoặc ghi đè.

## Các lớp
| Thành phần | Trách nhiệm |
|---|---|
| PetState | Trạng thái chuẩn và chuyển đổi dictionary |
| PetNeedsSystem | Hao hụt nhu cầu theo thời gian |
| PetBehaviorAgent | Chấm điểm nhu cầu, chọn hành vi ưu tiên |
| PetInteractionAgent | Chuyển thao tác người chơi thành thay đổi chỉ số |
| PetTimeSystem | Tính thời gian offline có giới hạn |
| PetAgentCoordinator | Điều phối tick, hành vi và autosave |
| PetRuntime | API facade cho scene/UI |
| PetHome | Màn hình dọc thử nghiệm, không chứa logic mô phỏng |

## Hành vi hiện có
- eat: thú cưng đang đói.
- sleep: thú cưng cần nghỉ.
- bath: thú cưng cần vệ sinh.
- play: thú cưng buồn chán.
- seek_attention: thú cưng cần tương tác.
- idle: không có nhu cầu nào vượt ngưỡng ưu tiên.

Các hành động chăm sóc mới được mô hình hóa ở mức dữ liệu và chỉ số. Hoạt ảnh, đồ ăn/vật phẩm, phòng tắm, mini-game, giọng nói và tiến hóa chưa được triển khai.

## Bảo toàn dữ liệu
- Không xóa Assets, data, core, behaviors hay công cụ dungeon trong đợt khởi tạo.
- Giữ nguyên SaveSystem v8 cũ; runtime thú cưng dùng file save riêng.
- Workbench và công cụ kiểm kê cũ vẫn tồn tại để tra cứu tài nguyên, nhưng không còn là màn hình khởi chạy.
- Chỉ cân nhắc xóa tài nguyên cũ sau kiểm kê license, dependency và backup.
