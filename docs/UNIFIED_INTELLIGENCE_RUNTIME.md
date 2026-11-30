# OpenMind — Unified Intelligence Runtime

## Mục tiêu

OpenMind dùng một runtime thống nhất cho model, master, agent, bot, module và platform adapter. Mọi tác vụ đi qua task contract, registry, policy, context và event lifecycle chung.

## Luồng thực thi

Client/API/CLI → Gateway & Input → Meta Router → Master Council → UnifiedBotRuntime/AgentRegistry → Capability & Tool Adapters → ModelProviderRouter/OM-0 → Knowledge + Memory → Output Normalizer.

- **Core / Kernel:** service registry, component registry, run context, lifecycle và shared services.
- **Platform:** client, compute, environment, simulation và device adapters. Chỉ platform có adapter đã đăng ký mới được xem là khả dụng.
- **Gateway / Proxy:** provider/model/tool routing, transport, allowlist, timeout, retry và health. Proxy catalog chỉ mô tả khả năng; endpoint chưa cấu hình không được coi là đang chạy.
- **Meta:** hiểu yêu cầu, chọn master/agent/bot, lập kế hoạch, phân bổ năng lực, đánh giá kết quả.
- **AI / Generative:** model registry, provider router, OM-0 inference và generative conversation.
- **Master:** hội đồng điều phối; phân công, giám sát phụ thuộc, tổng hợp và quality gate.
- **Agent:** đơn vị năng lực chuyên môn được đăng ký qua AgentRegistry.
- **Bot:** đơn vị thực thi tác vụ có danh tính, handler, lịch sử riêng, quyền riêng và khả năng phối hợp.
- **Knowledge / DataHub:** dữ liệu có cấu trúc, search, graph, dictionary, provenance và RAG.
- **Memory:** lịch sử theo phiên/tác vụ/bot; dữ liệu chia sẻ phải qua scope.
- **Input / Output:** chuẩn hóa đa phương thức, schema validation, streaming và response normalization.
- **Governance / Operations:** policy, approval, audit, observability, tests, benchmark, deployment và rollback.

## Bot runtime

library/agent_systems/unified_bot_runtime/ triển khai 9 bot từ agents/bots/registry.json:

1. research-analyst
2. study-tutor
3. software-engineer
4. document-analyst
5. content-studio
6. voice-assistant
7. multimodal-observer
8. project-coordinator
9. robotics-researcher

Mỗi bot có handler độc lập, lifecycle, giới hạn thời gian, AbortSignal, lịch sử giới hạn, event stream và thông điệp bot-to-bot. project-coordinator có thể phân công song song trong giới hạn cấu hình. Bot có thể chạy local fallback khi provider chưa sẵn sàng hoặc generative khi conversation provider được cấu hình.

READY có nghĩa handler đã được đăng ký và có thể nhận tác vụ; không đồng nghĩa mọi modality, model endpoint hay công cụ bên ngoài đã được cài đặt. Các giới hạn:
- Voice: xử lý văn bản/transcript; audio capture, ASR và TTS cần adapter.
- Multimodal: xử lý văn bản; image/video/audio cần adapter.
- Software Engineer: phân tích chỉ đọc; ghi repository, shell và test runner cần tool sandbox cùng approval.
- Robotics: nghiên cứu/mô phỏng ngoại tuyến; không có điều khiển phần cứng.

## Văn Hiến → OpenMind

Dữ liệu được chuẩn hóa vào library/knowledge_systems/vietnamese_literature/data/ và truy cập qua VietnameseLiteratureKnowledge. Runtime không phụ thuộc window, localStorage, service worker, HTML hay CSS của ứng dụng nguồn.

Kho tri thức tích hợp metadata tác giả/tác phẩm, thể loại, từ điển thể loại, danh ngôn, lý thuyết, câu hỏi chiêm nghiệm, biểu tượng, điển tích và Hán Việt. DataHub hỗ trợ tìm kiếm, truy vấn tác giả–tác phẩm, quan hệ thể loại/cảm xúc/tag và phân tích thi ca heuristic.

VietnameseLiteratureSpecialistNetwork đăng ký 11 chuyên gia: literature, poetics, knowledge, history, analysis, khúc tán thưởng, gợi mở, character, comparison, translation và fortune/reflection. Chuyên gia chỉ khẳng định điều dữ liệu có; mục chưa có dữ liệu được trả về là chưa khả dụng. Dịch thuật cần model provider. Phân tích thi luật là heuristic, không phải thẩm định học thuật.

## Cách sử dụng

```js
const result = await runtime.runBot(
  { question: "Phân tích Truyện Kiều" },
  { botId: "study-tutor", sessionId: "lesson-01" }
);

const collaboration = await runtime.collaborateBots({
  from: "project-coordinator",
  botIds: ["research-analyst", "document-analyst"],
  input: { goal: "Tổng hợp tư liệu về một chủ đề" }
});

const literary = await runtime.runLiterarySpecialist({
  specialistId: "knowledge",
  input: "Truyện Kiều"
});
```

## Kiểm thử

```bash
npm --prefix library/agent_systems test
```

Các bài test bao gồm đăng ký 9 bot, chạy độc lập, cộng tác, policy denial, provider generation, giới hạn modality, truy xuất dữ liệu văn học và 11 chuyên gia.
