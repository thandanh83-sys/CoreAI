<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Memory Systems

<p align="center"><em>Lưu trạng thái có chọn lọc, không biến mọi tương tác thành dữ liệu vĩnh viễn.</em></p>

## Thành phần

- `bounded-task-memory` — metadata kết quả task có giới hạn; không lưu prompt hay secret.
- `conversation-context-memory` — tham chiếu entity/intent trong bộ nhớ, không lưu raw message.
- `experience-archive` — execution metadata, trace rút gọn và evaluation outcome theo scope.
- `grid-memory` — trạng thái cell đã khám phá theo bản đồ.
- `unified-memory` — fact ledger có provenance, hỗ trợ retract và supersede.
- `versioned-state-store` — JSON persistence cục bộ, schema version và backup recovery.

Memory không đồng nghĩa model training. Mỗi store phải khai báo scope, retention và data contract. Không persist nội dung nhạy cảm chỉ vì component có khả năng lưu trữ.

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>
