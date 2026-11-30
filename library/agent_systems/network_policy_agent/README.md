<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Network Policy Agent

<p align="center"><em>Bộ kiểm tra tĩnh, chỉ đọc cho cấu hình mạng do caller cung cấp.</em></p>

## Khả năng

- `inspect-network-profile` — kiểm tra section, số lượng rule, duplicate và thiết lập rủi ro.
- `explain-network-rule` — giải thích rule có cú pháp được nhận diện.
- Trả findings kèm severity, chi tiết và khuyến nghị.

## Ranh giới

Agent chỉ đọc nội dung caller truyền vào. Nó **không** fetch URL, chạy script, gửi request, cài profile hay sửa cấu hình thiết bị. Xem profile như dữ liệu không đáng tin cậy.

Host có thể hiển thị báo cáo cho người dùng; áp dụng thay đổi cần một workflow riêng, được cấp quyền rõ ràng.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
