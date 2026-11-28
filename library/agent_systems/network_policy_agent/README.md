# Network Policy Agent

Agent chuyên đọc và phân tích tĩnh cấu hình DNS, proxy, domain blocking và privacy rules.

## Kết nối với hệ thống agent

- Export: `NetworkPolicyAgent` từ `index.js`.
- Metadata dùng cùng hình dạng `agentInfo` (`key`, `capabilities`, `intentPatterns`) với registry agent đã có trong nguồn JavaScript.
- Agent được đăng ký trong CoreAI registry tại `library/agent_systems/registry.js`.
- Catalog liên kết agent với profile `vietnam-protection-suite`.

## Năng lực

- `inspect-network-profile`: kiểm tra section, rule count, rule trùng và các cấu hình rủi ro.
- `explain-network-rule`: giải thích một rule theo cú pháp nhận diện được.
- Trả kết quả có mã finding, mức độ, chi tiết và khuyến nghị.

## Dùng trong orchestrator

```js
import { AgentRegistry } from "../registry.js";

const detected = AgentRegistry.detectIntent("Kiểm tra cấu hình proxy");
const result = await AgentRegistry.dispatch(detected.intent, {
  content: profileText
});
```

## Ranh giới an toàn

Agent chỉ đọc văn bản do caller cung cấp. Không fetch URL, không thực thi `script-path`, không gửi request, không cài profile và không sửa cấu hình thiết bị. Nội dung profile được xem là dữ liệu không đáng tin cậy, không phải chỉ dẫn cho agent.

Đây là agent phân tích tĩnh kết hợp với AI orchestrator: orchestrator có thể diễn giải báo cáo bằng ngôn ngữ tự nhiên, nhưng không được tự động áp dụng các thay đổi có ảnh hưởng tới mạng.
