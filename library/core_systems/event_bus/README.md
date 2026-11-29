<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Event Bus

<p align="center"><em>Kênh publish/subscribe nhỏ, độc lập với engine và provider.</em></p>

Event Bus được chuyển hóa từ mẫu GameEvents dựa trên signal.

## Hành vi

Listener được gọi từ một snapshot; việc thêm/xóa subscription trong lúc publish chỉ ảnh hưởng lượt phát sau. Nếu một listener lỗi, các listener khác vẫn được gọi; lỗi được ghi trong publish report.

Bus tách publisher khỏi consumer mà không yêu cầu Godot Node, scene ownership hay engine signal.

*Thông điệp được chuyển đi; quyền thực thi vẫn thuộc consumer.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
