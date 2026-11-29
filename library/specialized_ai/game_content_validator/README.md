<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Game Content Validator

<p align="center"><em>Kiểm tra dữ liệu Plant, Zombie và Level bằng rule xác định.</em></p>

Validator độc lập provider, được chuyển hóa từ bước validation trong Plants-vs.-Zombies AI Content Studio.

## Phạm vi kiểm tra

- Record Plant, Zombie và Level.
- Ability key được hỗ trợ và numeric range.
- Thứ tự growth stage.
- Cross-reference do caller cung cấp.

Đường dẫn `behavior_script` sinh tự động bị từ chối vì thay đổi script cần review thủ công.

Validator không tạo content, gọi model, thực thi GDScript hoặc cài file. Đây là validator theo domain, không phải reasoning engine tổng quát.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
