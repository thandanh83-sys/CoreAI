# OpenMind Hybrid MoE

## Model boundary

Hybrid MoE là một decoder-only model nghiên cứu riêng với model ID openmind-om0-hybrid-moe, tokenizer byte-level và checkpoint schema riêng. Nó không nạp, sửa hoặc ghi đè checkpoint OM-0.

Implementation có RMSNorm, RoPE, low-rank latent KV projection, SwiGLU shared experts, top-k routed experts và load-balancing auxiliary loss. Đây là model nghiên cứu nhỏ, không phải tái hiện DeepSeek-V3/R1 và không phải hợp nhất trọng số DeepSeek/Claude.

## Trạng thái runtime

Hybrid MoE hiện chỉ còn workflow train/status cho nghiên cứu. HTTP inference server, lệnh serve và HybridMoE HTTP provider đã bị vô hiệu hóa. Canonical OpenMind runtime chỉ chạy native OM-0. Không đặt OPENMIND_HYBRID_MOE=true hoặc OPENMIND_HYBRID_MOE_BASE_URL.

## Train

Cài PyTorch trong Python local environment, chuẩn bị UTF-8 text do bạn sở hữu hoặc có quyền sử dụng, rồi:

~~~bash
python -m library.foundation_models.hybrid_moe_lm train \
  --data training-data/hybrid-vi \
  --output artifacts/hybrid-moe/checkpoint.pt \
  --steps 100 \
  --device auto
~~~

Checkpoint Hybrid MoE không tự động trở thành model của canonical runtime. Cần thiết kế một native local execution path, test, benchmark và review trước khi xem xét tích hợp.

## Kiểm thử và giới hạn

~~~bash
python -m unittest discover -s library/foundation_models -p 'test_*.py' -v
~~~

Một checkpoint tồn tại không chứng minh chất lượng. Model phải được đánh giá trên validation data độc lập, kiểm tra memory/runtime footprint, provenance và safety trước khi dùng.
