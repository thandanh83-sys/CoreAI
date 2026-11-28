# Network configuration profiles

Thư mục này chứa profile cấu hình proxy/DNS/firewall ở cấp ứng dụng. Đây là **tài nguyên cấu hình mạng**, không phải AI module và không nằm trong taxonomy của library/.

## Profiles

- `proxy/vietnam-protection-suite.conf`: danh sách chặn domain quảng cáo/telemetry, tùy chọn DNS và định tuyến DIRECT cho domain Việt Nam.

## Trước khi sử dụng

- Xác nhận ứng dụng proxy hỗ trợ cú pháp .conf và các trường trong profile.
- Profile không chứa proxy server, credentials hoặc subscription.
- Rule `FINAL,DIRECT` gửi mọi kết nối không khớp rule trước đó ra kết nối trực tiếp; nó không dùng proxy.
- Chặn tracker/analytics rộng có thể làm lỗi đăng nhập, thông báo, liên kết sâu, đo lỗi hoặc một số chức năng ứng dụng.
- Các rule YouTube chỉ chặn một số domain quảng cáo đã liệt kê; không bảo đảm loại bỏ quảng cáo video phân phối cùng hạ tầng nội dung.
- Không có script từ xa, không can thiệp receipt/thuê bao và không bật HTTPS MITM.
