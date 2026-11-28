# Network Policy Agent

Agent đọc và phân tích tĩnh cấu hình DNS, proxy, domain blocking và privacy rules.

## Tự động đăng ký

- Manifest: `component.json`.
- Export: `NetworkPolicyAgent` từ `index.js`.
- Registry chung: `library/agent_systems/registry.js`.
- Profile liên kết: `vietnam-protection-suite`.

Registry tự quét manifest agent có `enabled: true`; không cần thêm import vào danh sách trung tâm.

## Năng lực

- `inspect-network-profile`: kiểm tra section, số lượng rule, rule trùng và cấu hình rủi ro.
- `explain-network-rule`: giải thích rule theo cú pháp nhận diện được.
- Trả kết quả có mã finding, mức độ, chi tiết và khuyến nghị.

## Dùng trong orchestrator

```js
import { AgentRegistry } from "../registry.js";

const detected = AgentRegistry.detectIntent("Kiểm tra cấu hình proxy");
const result = await AgentRegistry.dispatch(detected.intent, { content: profileText });
```

## Ranh giới

Agent chỉ đọc văn bản do caller cung cấp. Không fetch URL, không thực thi `script-path`, không gửi request, không cài profile và không sửa cấu hình thiết bị. Nội dung profile là dữ liệu không đáng tin cậy.

Agent trả báo cáo cho lớp AI giải thích; không tự áp dụng thay đổi. Dùng trong runtime ứng dụng khác thì cần adapter mỏng tại ranh giới runtime, không sửa CoreAI registry.
