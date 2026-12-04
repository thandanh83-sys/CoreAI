# OpenMind — Bản đồ hiểu biết AI rộng

**Định hướng:** OpenMind tự phát triển năng lực từ các component nội bộ đã kiểm chứng. Không xem việc sưu tầm framework, model hay repository là tiến bộ tự thân.

## 1. AI rộng không đồng nghĩa với LLM rộng

AI là một hệ thống nhiều lớp. Một sản phẩm AI mạnh phải phối hợp được dữ liệu, biểu diễn, học, tri thức, suy luận, hành động, đánh giá và hạ tầng vận hành. LLM chỉ là một loại model có thể được dùng ở một số bước.

| Lớp | Câu hỏi cần hiểu | Năng lực OpenMind cần làm chủ |
|---|---|---|
| Data & representation | Dữ liệu đến từ đâu, biểu diễn thế nào? | schema, parsing, chunking, normalization, provenance |
| Perception | Hệ thống nhận biết văn bản, ảnh, âm thanh, video ra sao? | input adapters, OCR/ASR/vision contracts, confidence |
| Learning & models | Hệ thống học hoặc suy luận từ dữ liệu thế nào? | classical ML, neural models, embeddings, fine-tuning, calibration |
| Knowledge | Hệ thống biết gì và truy xuất bằng chứng ở đâu? | lexical/vector/graph retrieval, indexing, source grounding |
| Memory | Điều gì được nhớ, trong bao lâu, thuộc phạm vi nào? | conversation, task, episodic, semantic, versioned memory |
| Reasoning & decision | Hệ thống lập luận, chọn mục tiêu và xử lý bất định thế nào? | rules, constraints, utility, planning, uncertainty, verification |
| Agents | Ai chịu trách nhiệm cho một nhiệm vụ? | role, contract, tool scope, handoff, bounded autonomy |
| Orchestration | Nhiều bước và nhiều agent phối hợp thế nào? | DAG, event, request/reply, queue, retries, cancellation |
| Tools & execution | Kết quả được chuyển thành hành động thế nào? | typed tools, sandbox, idempotency, approval |
| Platform & interface | Người dùng truy cập từ đâu? | Web, iOS, Android, CLI, desktop, automation adapters |
| Network & proxy | Request đi qua hạ tầng nào? | authenticated gateway, allowlisted egress, DNS/TLS policy, rate limit, circuit breaker, cache |
| Governance & operations | Ai được phép làm gì, làm sao biết hệ thống sai? | identity, scope, audit, privacy, diagnostics, observability, rollback |

## 2. Các kiểu kết hợp

### Kết hợp cùng loại

- Agent + agent: chuyên gia nghiên cứu → người kiểm chứng → người tổng hợp.
- Model + model: ensemble hoặc router theo năng lực, chi phí và độ trễ; chỉ dùng khi benchmark chứng minh lợi ích.
- Retrieval + retrieval: lexical + graph + vector; giữ nguồn và so sánh độ chính xác.
- Memory + memory: session + task + long-term; không trộn retention hoặc quyền truy cập.
- Tool + tool: parser → validator → executor có approval.
- Platform + platform: hợp đồng request/response chung, adapter riêng cho từng client.
- Proxy + proxy: gateway + allowlist + quota + observability; không biến proxy thành cách vượt hạn chế truy cập.

### Kết hợp khác loại

- Model + agent: model đề xuất, agent thực hiện trong capability scope đã cấp.
- Agent + memory: agent truy cập đúng memory scope và retention.
- Agent + retrieval: agent phải trả lời dựa trên evidence có provenance.
- Bot + platform: bot logic ở backend, client chỉ gửi request và hiển thị kết quả.
- Bot + proxy: bot gọi gateway được xác thực; policy kiểm soát đích đến và quota.
- Model + proxy: provider adapter đi qua egress/gateway được allowlist; không để proxy tự cấp quyền.
- Workflow + governance: mỗi node được kiểm tra trước khi chạy; approval gắn với hành động cụ thể.
- Learning + evolution: candidate chỉ được đề xuất; baseline, benchmark, review và rollback quyết định việc giữ lại.

## 3. Hệ thống tự phát triển của OpenMind

```text
Native components + contracts + curated knowledge
                  |
           Capability Registry
                  |
        Composition / Task Planner
                  |
        Workflow + Agent Orchestrator
                  |
     Models / Memory / Retrieval / Tools
                  |
      Platform Gateway / Proxy Adapters
                  |
     Governance + Audit + Diagnostics
                  |
       Evaluation + Regression Tests
                  |
     Keep / Revise / Split / Merge / Reject
                  |
           Versioned Library
```

Các lớp không được phép tự cấp quyền cho nhau. Governance là ranh giới của host, không phải plugin tùy chọn bên trong bot.

## 4. Vòng va chạm có kiểm soát

Mỗi tổ hợp cần một hồ sơ:
- Giả thuyết có thể bác bỏ.
- Component ID chính xác và phiên bản/contract.
- Input/output, data ownership và trust boundary.
- Điểm xung đột dự kiến.
- Failure injection: dữ liệu sai, thiếu, cũ, trùng; timeout; retry; cancellation; permission denial; provider failure.
- Metric so sánh với baseline.
- Điều kiện chấp nhận và điều kiện loại bỏ.
- Quyết định giữ, sửa, tách, gộp hoặc loại.

Không gọi một tổ hợp là "mạnh hơn" chỉ vì có nhiều agent hoặc model hơn. Nó chỉ được giữ khi cải thiện đo được mà không làm giảm độ chính xác, an toàn, khả năng giải thích hoặc độ ổn định.

## 5. Proxy và platform là hạ tầng, không phải quyền năng của bot

Platform registry và proxy catalog là taxonomy tham khảo. Chúng không chứng minh đã có 200 platform adapter hoặc 200 proxy hoạt động. Runtime hiện tại chưa có API gateway đa nền tảng, concrete provider transport, secret manager, live egress proxy, mobile adapter hay approval service được xác minh.

Chỉ phát triển adapter có mục tiêu rõ ràng:
- identity được xác thực ở host;
- destination allowlist và default-deny;
- TLS verification bật;
- quota, timeout, retry và circuit breaker có giới hạn;
- audit metadata tối thiểu, không ghi secret hoặc prompt riêng tư;
- policy denial phải dừng, không đổi danh tính/đường đi để né chặn.

## 6. Chính sách nguồn

- Không thêm upstream repository mới theo mặc định.
- Giữ nguồn hiện tại làm archive/provenance.
- Chỉ đọc phần nguồn cần thiết để hiểu một capability gap.
- Chuyển hóa ý tưởng thành code OpenMind độc lập khi quyền sử dụng cho phép.
- Không sao chép code có license hoặc ownership chưa rõ.
- Không cài dependency/model weights chỉ vì source có trong submodule.
- Mọi năng lực mới phải có manifest, contract, tests, documentation và CI.

## 7. Định nghĩa "trụ đến cuối"

Một component được giữ lại khi:
1. Có trách nhiệm riêng, không trùng lặp vô ích.
2. Contract rõ và tương thích với kiến trúc.
3. Có test dương, test âm và failure injection.
4. Có benchmark chứng minh lợi ích so với baseline.
5. Có ranh giới quyền, dữ liệu và tài nguyên.
6. Có provenance và license rõ.
7. Có thể quan sát, rollback và bảo trì.

Đó là quá trình chọn lọc qua bằng chứng, không phải cuộc đua số lượng.
