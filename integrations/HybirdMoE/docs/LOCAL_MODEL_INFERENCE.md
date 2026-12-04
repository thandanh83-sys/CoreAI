# HYBIRD Local Runtime — run the model cores

HYBIRD MoE currently uses two independently published GGUF checkpoints:

- **HYBIRD Language Core** — upstream Qwen3-4B-Instruct-2507 Q4_K_M.
- **HYBIRD Reasoning Core** — upstream DeepSeek-R1-0528-Qwen3-8B Q4_K_M.

These are project-facing role names. The original model identities and their licenses remain unchanged in the checkpoint manifests.

## 1. Restore a core from Git LFS parts

Run from the repository root. The restore tool checks part hashes and the final SHA-256.

Reasoning Core:

```bash
python tools/restore_gguf_checkpoint.py \
  --checkpoint-dir weights/published-checkpoints/deepseek-r1-0528-qwen3-8b-q4_k_m \
  --output ./models/HYBIRD-Reasoning-Core.gguf
```

Language Core:

```bash
python tools/restore_gguf_checkpoint.py \
  --checkpoint-dir weights/published-checkpoints/qwen3-4b-instruct-2507-q4_k_m \
  --output ./models/HYBIRD-Language-Core.gguf
```

## 2. Install the local inference runtime

```bash
python -m pip install -r tools/requirements-gguf-inference.txt
```

## 3. Run HYBIRD Reasoning Core

```bash
python tools/run_local_gguf.py \
  --model ./models/HYBIRD-Reasoning-Core.gguf \
  --prompt "Reason through this problem carefully, then provide a concise conclusion." \
  --context-size 8192 --max-tokens 1024
```

## 4. Run HYBIRD Language Core

```bash
python tools/run_local_gguf.py \
  --model ./models/HYBIRD-Language-Core.gguf \
  --prompt "Write a clear explanation in Vietnamese, preserving all diacritics." \
  --context-size 8192 --max-tokens 1024
```

The default is CPU inference. Add `--gpu-layers -1` only when the installed llama.cpp build and the computer's GPU support it. Model loading and context use additional RAM/VRAM beyond the on-disk GGUF size. If memory is limited, reduce context size and run one model at a time.

## What this runtime does and does not do

The current runner performs local text generation for one selected GGUF per process. It does not yet provide:

- Automatic routing between the two HYBIRD cores.
- A persistent multi-turn agent runtime.
- Automatic MCP tool execution.
- Persistent conversation memory or RAG.
- A chat UI or production local API.

For web research, start the separate HYBIRD Web Research service and connect its MCP server as described in [LOCAL_WEB_SEARCH.md](LOCAL_WEB_SEARCH.md). The model inference process does not need a hosted LLM API. Live search requires Internet access.

Hardware suitability and actual generation quality must be tested on the target computer; repository CI checks do not establish performance on that machine.
