# OM-0 — Foundation model

OM-0 is OpenMind's small, byte-level decoder-only language-model experiment. It is initialized randomly and trained on an explicitly supplied corpus. It does not silently import third-party model weights.

## Current architecture

- UTF-8 byte tokenizer with 259 IDs (including PAD/BOS/EOS).
- UTF-8-constrained generation masks invalid continuation bytes and invalid Unicode scalar encodings.
- RMSNorm and SwiGLU feed-forward blocks.
- Causal self-attention.
- RoPE positional encoding for new runs; learned positional embeddings remain supported for older checkpoints.
- Grouped-query attention (GQA) with configurable key/value head count.
- Tied token embedding and output projection.
- AdamW training, gradient clipping, held-out validation loss and resumable checkpoints.

The RoPE/GQA implementation is native OpenMind code. The architecture choice was informed by public model configurations from [SmolLM2-135M](https://huggingface.co/HuggingFaceTB/SmolLM2-135M) (Apache-2.0) and [Qwen2.5-0.5B](https://huggingface.co/Qwen/Qwen2.5-0.5B) (Apache-2.0). Their learned weights and tokenizer files are not compatible with OM-0's 259-token byte vocabulary and 128-wide model, so they are not copied into OM-0.

## Native inference server

OpenMind cung cấp model server riêng trong `om0_server.py`, sử dụng checkpoint OM-0 do pipeline `om0_training.py` tạo. Server mặc định chỉ bind `127.0.0.1:8765`; khi bind địa chỉ khác loopback, phải đặt `OPENMIND_MODEL_SERVER_TOKEN`, và các endpoint model yêu cầu bearer token. Docker Compose chạy server trên private network, không publish cổng model ra Internet.

Tạo checkpoint và chạy server:

~~~bash
python library/foundation_models/openmind_lm.py train --data training-data/om0 --output artifacts/openmind-om0.pt --steps 500 --seq-len 128 --d-model 64 --layers 2 --heads 4 --kv-heads 2 --batch-size 1 --device cpu
python library/foundation_models/openmind_lm.py status --checkpoint artifacts/openmind-om0.pt
python library/foundation_models/openmind_lm.py serve --checkpoint artifacts/openmind-om0.pt --host-port 8765
~~~

Runtime mặc định dùng `openmind-om0` tại `http://127.0.0.1:8765/v1`; không sử dụng third-party model API. Chỉ chấp nhận loopback hoặc service nội bộ `om0-model` của Docker Compose. Remote base URL và `OPENMIND_API_KEY` bị từ chối. `OPENMIND_MODEL_SERVER_TOKEN` chỉ dùng để xác thực tới server nội bộ của OpenMind.

## Python virtual environment

OM-0 is an optional Python runtime inside the larger Node.js/ESM repository. Keep its PyTorch dependency isolated from the JavaScript library and unrelated Python tools.

From the repository root:

~~~bash
python -m venv .venv
~~~

Activate it in PowerShell:

~~~powershell
.\.venv\Scripts\Activate.ps1
~~~

Or in Git Bash:

~~~bash
source .venv/Scripts/activate
~~~

Install PyTorch:

~~~bash
python -m pip install --upgrade pip
python -m pip install torch
python -c "import torch; print(torch.__version__); print('CUDA:', torch.cuda.is_available())"
~~~

The default PyPI wheel is not a guarantee of CUDA support on every host. For GPU acceleration, select the PyTorch wheel matching the host OS, Python version, CUDA runtime and driver using the official PyTorch installation selector. The repository does not include or create a user's local virtual environment or model checkpoint.

## Hugging Face source review

| Repository | What is useful | Why its weights are not loaded into OM-0 |
|---|---|---|
| [openai-community/gpt2](https://huggingface.co/openai-community/gpt2) — MIT | Decoder-only causal language-model reference | GPT-2 uses 50,257 tokens, hidden size 768 and learned absolute positions |
| [HuggingFaceTB/SmolLM2-135M](https://huggingface.co/HuggingFaceTB/SmolLM2-135M) — Apache-2.0 | Llama-family RoPE, RMSNorm, SwiGLU and GQA configuration | 49,152 tokens, hidden size 576, 30 layers and 9 query / 3 KV heads |
| [Qwen/Qwen2.5-0.5B](https://huggingface.co/Qwen/Qwen2.5-0.5B) — Apache-2.0 | GQA and RoPE configuration reference | 151,936 tokens, hidden size 896, 24 layers and 14 query / 2 KV heads |
| [NlpHUST/gpt2-vietnamese](https://huggingface.co/NlpHUST/gpt2-vietnamese) | Vietnamese-language GPT-2 comparison and evaluation reference | GPT-2 dimensions/tokenizer differ; the repository metadata inspected did not declare a license, so weights/code are not imported |
| [roneneldan/TinyStories-1M](https://huggingface.co/roneneldan/TinyStories-1M) | Small-model research reference | GPT-Neo model and English story domain; its license was not verified in the inspected metadata |

References are for architecture review, not a claim that OM-0 is equivalent to these models. All model parameters in an OM-0 checkpoint are trained by OpenMind's own training loop.

## Training data policy

Accepted input:
- .txt files containing text that the user owns or is licensed to use.
- .jsonl teacher examples that have passed the existing local-teacher provenance checks and have been manually reviewed and marked approved.

Unreviewed teacher output is not used for training. teacher_prompts.jsonl contains prompts only; it is not a training corpus. Do not copy an entire third-party model repository or its weights into the native runtime directory.

The repository includes a small UTF-8 starter corpus in `training-data/om0/`, separated into mathematics, physics, chemistry, biology, programming, literature, English, reasoning and general knowledge. These authored examples support smoke tests and initial experiments; they are not a large-scale pretraining dataset and do not guarantee strong answer quality.

## Verify the local checkpoint before serving

Check whether a checkpoint exists and whether its metadata and model weights load strictly:

~~~bash
python library/foundation_models/openmind_lm.py status --checkpoint artifacts/openmind-om0.pt --device auto
~~~

The command returns `ready` only after loading the checkpoint and validating the model state dictionary. A missing or corrupt checkpoint exits with a non-zero status. It does not create a checkpoint or claim that training has completed.

## Train a new OM-0 checkpoint

From the repository root, after activating the virtual environment and installing PyTorch:

~~~bash
python library/foundation_models/openmind_lm.py train \
  --data training-data/om0 \
  --output artifacts/openmind-om0.pt \
  --steps 500 --seq-len 128 \
  --d-model 64 --layers 2 --heads 4 --kv-heads 2 \
  --position-embedding rotary --rope-theta 10000 \
  --batch-size 1 --device cpu
~~~

Continue from a checkpoint using the configuration stored inside it:

~~~bash
python library/foundation_models/openmind_lm.py train \
  --data /path/to/owned-or-licensed-corpus \
  --resume artifacts/openmind-om0.pt \
  --output artifacts/openmind-om0.pt \
  --steps 1000 --device auto
~~~

The resume command restores the checkpoint's architecture configuration. It intentionally does not silently change tokenizer or architecture parameters mid-run.

## Verified repository training state

The repository tracks the small subject-separated starter corpus under `training-data/om0/`. It does not track OM-0 checkpoints (.pt/.pth), private datasets or completed user training runs. A real run requires a local Python environment with PyTorch. Expand the starter corpus with accurate, properly licensed material before drawing conclusions about model quality.

CI runs the full OM-0 test suite in a dedicated job that installs the CPU PyTorch wheel. This makes model-forward, backward, generation and training-data tests execute instead of silently skipping when PyTorch is absent from the generic Python job.


## Experimental Hybrid Transformer + MoE architecture

`hybrid_moe_model.py` adds a second, isolated architecture experiment inspired by the supplied Hybrid Transformer design:

- RMSNorm and RoPE positional rotation.
- Causal scaled-dot-product attention.
- MLA-inspired low-rank latent K/V factorization.
- SwiGLU feed-forward experts.
- Always-on shared experts plus top-k routed experts.
- Router load-balancing loss and router z-loss.
- Residual Transformer blocks and tied input/output embeddings.
- Greedy or temperature/top-k autoregressive generation.

The default vocabulary size is 259 so the model can use the existing OM-0 byte-token IDs. The architecture is native OpenMind code; it does not load DeepSeek weights or claim to reproduce the full DeepSeek MLA implementation. In particular, this first version does not implement an inference KV cache, expert parallelism, distributed training or capacity-based token dropping.

### Current integration boundary

This is deliberately an additive experiment, not a replacement for the stable `OpenMindDecoderLM` path. Hybrid has a separate CLI (`hybrid_moe_lm.py`), training/checkpoint lifecycle (`hybrid_moe_training.py`), loopback inference server (`hybrid_moe_server.py`) and provider adapter (`model_provider_router/hybrid-moe-provider.js`). `ModelProviderRouter` and `GenerativeAI` have adapter-level tests, and `createOpenMindRuntime()` can register the Hybrid provider when `OPENMIND_HYBRID_MOE=true`. The default runtime remains unchanged unless explicitly configured. This proves a local integration path, not a completed end-to-end production deployment or a trained model.

The JavaScript Unified Generative Runtime remains the application orchestrator for Agents, Bots, Masters, Experts, Skills, Prompts, knowledge and governance. A model architecture is only a foundation-model implementation; it does not replace those registries or grant Agent execution permissions.


## OpenMind Vision-Language Model (VLM)

OpenMind VLM is a native image-conditioned model, separate from the text-only OM-0 checkpoint. It combines a trainable Vision Transformer patch encoder, a learned vision-to-language projection, modality embeddings and the OM-0 causal decoder. Visual patch tokens are prepended to the text sequence, allowing the decoder to attend to image context while generating text.

The VLM is randomly initialized and loads no third-party weights. It is an experimental architecture, not a claim of pretrained visual understanding. Real training requires PyTorch, Pillow and a reviewed local image/text JSONL manifest. Approved rows require `review_status: "approved"`, `reviewed_by`, `license`, relative `image`, `prompt`, `response` and `split` (`train` or `validation`). Pending/rejected rows are not trained; image paths escaping the dataset root are rejected.

Example manifest row:

```json
{"review_status":"approved","reviewed_by":"dataset-reviewer","license":"CC-BY-4.0","image":"images/example.jpg","prompt":"Mô tả nội dung ảnh.","response":"Ảnh thể hiện ...","split":"train"}
```

Train from random initialization:

```bash
python -m pip install torch pillow
python library/foundation_models/openmind_vlm.py train \
  --manifest /path/to/approved-image-text.jsonl --image-root /path/to/dataset \
  --output artifacts/openmind-vlm.pt --steps 1000 --device auto
```

Validate a saved checkpoint and run image-conditioned generation:

```bash
python library/foundation_models/openmind_vlm.py status --checkpoint artifacts/openmind-vlm.pt
python library/foundation_models/openmind_vlm.py generate --checkpoint artifacts/openmind-vlm.pt \
  --image /path/to/image.jpg --prompt "Hãy mô tả những gì nhìn thấy trong ảnh."
```

Production integration continues to use `MultimodalAdapterRegistry` as the security boundary. The host must resolve scoped asset IDs, authorize `process-image`, and install an image handler that invokes a loaded VLM checkpoint. Untrusted callers do not supply arbitrary filesystem paths or URLs to the model. This source change does not create a trained checkpoint or claim production deployment.
