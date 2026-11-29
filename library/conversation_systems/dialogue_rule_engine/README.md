<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Dialogue Rule Engine

<p align="center"><em>Chọn lời thoại và kiểm tra điều kiện tương tác bằng luật tường minh.</em></p>

Component xác định được chuyển hóa từ logic lời thoại lần đầu của NPC và điều kiện portal trong Dungeon.

## Hành vi

- Chọn thoại được biên soạn trước theo flag, knowledge ID, context và priority.
- Phân biệt lần ghé đầu và lần ghé lại.
- Đánh giá điều kiện mở khóa và trả về yêu cầu còn thiếu dưới dạng cấu trúc.

Component không sinh hội thoại tự do và không gọi language model. Lớp hội thoại tương lai có thể dùng nó làm nền tảng state/grounding.

*Luật rõ ràng giúp biết vì sao một câu thoại được chọn.*

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
