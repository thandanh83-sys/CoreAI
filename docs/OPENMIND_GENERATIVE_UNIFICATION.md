# OpenMind — Generative Runtime hợp nhất

**Trạng thái:** Generative runtime đã tích hợp trực tiếp với UnifiedBotRuntime và kho tri thức Văn Hiến đã chuẩn hóa.

## Luồng thực thi

```text
Client / API / CLI
  -> OpenMindGenerativeRuntime
       |-> catalog search (read-only)
       |-> UnifiedBotRuntime (9 first-party bots)
       |     |-> local task handlers
       |     |-> bounded bot-to-bot collaboration
       |     |-> per-bot history + events
       |-> VietnameseLiteratureKnowledge
       |     |-> author/work search + graph
       |     |-> literary dictionaries + theory
       |     |-> 11 literary specialist handlers
       |-> GenerativeConversation
              -> GenerativeAI
                    -> ModelProviderRouter
                          -> configured provider / OM-0 endpoint
  -> Master Council / planning / output normalization
```

## Trạng thái thực tế

- 9 bot handler đã được đăng ký và có thể nhận tác vụ độc lập.
- Local fallback hỗ trợ intake, lập dàn ý, text review, triage và truy xuất tri thức.
- Model-based generation hoạt động khi GenerativeConversation và provider được cấu hình; việc tạo service không chứng minh endpoint đã kết nối.
- Bot collaboration có giới hạn song song, số lần ủy thác, timeout và policy.
- Voice và multimodal cần adapter audio/vision/video; không tự nhận đã xử lý modality nếu adapter chưa có.
- Software Engineer hiện là read-only; ghi file, shell và test runner cần sandbox tool cùng approval.
- Robotics Researcher chỉ nghiên cứu/mô phỏng ngoại tuyến; không điều khiển thiết bị vật lý.
- 11 chuyên gia Văn Hiến được hợp nhất thành các handler chuyên môn; dịch thuật cần provider. Phân tích thi pháp là heuristic và không chấm điểm tác phẩm.

## Văn Hiến

Dữ liệu tác giả, tác phẩm, thể loại, từ điển, lý thuyết, danh ngôn, biểu tượng, điển tích, Hán Việt và câu hỏi chiêm nghiệm đã được chuyển vào library/knowledge_systems/vietnamese_literature/data/. Runtime không phụ thuộc HTML/CSS, browser globals, localStorage hoặc service worker của ứng dụng nguồn.

## API chính

- runtime.runBot(input, { botId, sessionId, signal })
- runtime.collaborateBots({ from, botIds, input, signal })
- runtime.runProject({ goal, botIds, signal })
- runtime.runLiterarySpecialist({ specialistId, input, signal })
- runtime.getStatus() — tách trạng thái handler, provider, knowledge và master council.

Xem Unified Intelligence Runtime và chạy npm --prefix library/agent_systems test để kiểm tra.
