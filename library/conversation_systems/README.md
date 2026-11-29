<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Hệ thống hội thoại

<p align="center"><em>Luật đối thoại rõ ràng, tách biệt khỏi lớp sinh ngôn ngữ.</em></p>

Các component trong nhóm này xử lý quy tắc hội thoại và câu hỏi theo cấu trúc. Chúng không mặc định có mô hình ngôn ngữ.

## Thành phần

- `contemplative-question-engine` — tạo một nhóm câu hỏi gợi mở từ tín hiệu cấu trúc được cung cấp.
- `dialogue-rule-engine` — chọn thoại đã viết sẵn và đánh giá điều kiện tương tác từ flag, knowledge record và context.

Giữ riêng **thoại đã biên soạn**, đánh giá state và lớp generation tương lai. Component chỉ chọn/kiểm tra không được tự bịa ra lời thoại.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
