# HYBIRD MoE — published core checkpoints

The first two selected model checkpoints are stored on the `main` branch through Git LFS. HYBIRD role names describe how the project uses each model; they do not replace upstream model identity, ownership, licensing, or provenance.

Each checkpoint directory includes an immutable upstream revision, manifest, SHA-256 inventory, license notices, and restore instructions.

## Batch 1 — HYBIRD Reasoning Core

**Upstream model:** DeepSeek-R1-0528-Qwen3-8B Q4_K_M

- Format/runtime: GGUF / llama.cpp
- Size: 5,027,782,720 bytes
- Git LFS parts: 3
- SHA-256: `713d3a7a93f306763a6de2b5e9f9350e3aeee3bbfe8c3ee0066b61939feaa332`
- [GitHub upload workflow](https://github.com/thandanh83-sys/HybirdMoE/actions/runs/47246947314)
- Directory: `deepseek-r1-0528-qwen3-8b-q4_k_m/`
- HYBIRD role: multi-step reasoning specialist.

Restore:

    python tools/restore_gguf_checkpoint.py --checkpoint-dir weights/published-checkpoints/deepseek-r1-0528-qwen3-8b-q4_k_m --output ./models/HYBIRD-Reasoning-Core.gguf

## Batch 2 — HYBIRD Language Core

**Upstream model:** Qwen3-4B-Instruct-2507 Q4_K_M

- Format/runtime: GGUF / llama.cpp
- Size: 2,497,281,120 bytes
- Git LFS parts: 2
- SHA-256: `3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597`
- [GitHub upload workflow](https://github.com/thandanh83-sys/HybirdMoE/actions/runs/47247812321)
- Directory: `qwen3-4b-instruct-2507-q4_k_m/`
- HYBIRD role: instruction following, conversation, text generation, and tool-oriented responses.

Restore:

    python tools/restore_gguf_checkpoint.py --checkpoint-dir weights/published-checkpoints/qwen3-4b-instruct-2507-q4_k_m --output ./models/HYBIRD-Language-Core.gguf

The original Qwen model remains the source of this component. Connect tools through an MCP host; the example configuration alone does not implement a running agent.

## HYBIRD Web Research

Neither checkpoint contains a live web index. HYBIRD Web Research uses the local SearXNG + MCP layer documented in `docs/LOCAL_WEB_SEARCH.md`. Search requires Internet access and sends queries to configured search engines; local model inference does not require a hosted model API.

## Storage and rights

Combined GGUF payload size: **7,525,063,840 bytes**.

Upstream model/base-model license notices are included with each checkpoint. Preserve them and review applicable terms before redistribution or repackaging. HYBIRD MoE's project identity does not imply ownership of the upstream weights.
