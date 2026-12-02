# Foundation Models

> OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.

## Tổng quan

OM-0 là decoder-only byte-level language model do OpenMind tự triển khai, khởi tạo ngẫu nhiên và huấn luyện trên corpus được cung cấp.

## Phạm vi và cách dùng

Kiến trúc gồm byte tokenizer, causal attention, RMSNorm, SwiGLU, RoPE, GQA và checkpoint resumable; model server OpenAI-compatible mặc định loopback `127.0.0.1:8765`.

## Liên kết và tích hợp

CLI `openmind_lm.py` hỗ trợ train/status/generate/serve. Cần PyTorch và checkpoint do host huấn luyện. Xem `docs/SELF_HOSTED_ASSISTANT_SETUP.md`.

## Trạng thái và nguyên tắc vận hành

Không tương thích trực tiếp với weights/tokenizer Qwen/GPT. Không gọi OM-0 pretrained hoặc production-quality nếu chưa có benchmark.

## Kiểm tra

Từ repository root, chạy các kiểm thử phù hợp với component và môi trường đã cài. Với thư viện JavaScript/ESM, bộ kiểm thử tổng hợp là:

```bash
npm --prefix library test
```

Lệnh này kiểm tra code trong repository; không chứng minh model weights, external services, host extensions hoặc deployment đã được cấu hình trên máy đích.
