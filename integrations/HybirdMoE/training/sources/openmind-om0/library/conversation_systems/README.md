# Conversation Systems

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

Components cho dialogue rules và structured question generation.

## Phạm vi và cách dùng

DialogueRuleEngine chọn thoại đã biên soạn theo flag/knowledge/context; contemplative question engine tạo câu hỏi từ tín hiệu cấu trúc.

## Liên kết và tích hợp

Tách authored dialogue và state evaluation khỏi language generation.

## Trạng thái và nguyên tắc vận hành

Không mặc định có LLM hoặc sinh tự do.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
