# OpenMind Hybrid MoE

## Model boundary

Hybrid MoE is a separate experimental decoder-only model with model ID `openmind-om0-hybrid-moe`, byte tokenizer ID `openmind-byte-v1`, and checkpoint schema 1. It does not load, modify, convert or overwrite OM-0 checkpoints. OM-0 remains unchanged.

The implementation includes RMSNorm, RoPE, low-rank latent KV projection (MLA-inspired; K/V are expanded for attention and a compressed latent KV cache is **not** implemented), SwiGLU shared experts, top-k routed experts and a load-balancing auxiliary loss. It is a small research model, not a reproduction of DeepSeek-V3/R1 and not a merge of Claude/DeepSeek weights.

## Install

Install PyTorch in the local Python environment using the official PyTorch installation selector for the user's OS and hardware. No cloud service is required. Python tests skip model-specific checks when PyTorch is absent.

## Prepare data

Create a private local directory containing UTF-8 `.txt` files and/or teacher `.jsonl` records. Text files must be written, owned, or licensed for use. JSONL records are accepted only through OM-0's existing provenance-checked reader: samples must be marked `approved`, include `reviewed_by`, and match an enabled local teacher in `CATALOG/index.json`. Review accuracy, personal information, secrets, harmful content and licensing before training. Keep datasets and checkpoints outside Git; `training-data/` and `artifacts/` are local runtime data.

This reuses the existing approved teacher-data pipeline; it does not claim to automatically curate Vietnamese corpora or validate arbitrary web data. Use Vietnamese examples with clear spelling, punctuation, diverse topics and correct answers; keep a separate held-out validation split.

## Train

From repository root:

```bash
python -m library.foundation_models.hybrid_moe_lm train --data training-data/hybrid-vi --output artifacts/hybrid-moe/checkpoint.pt --steps 100 --device auto
```

This default configuration is a small smoke/research configuration, not a production model. For a quick CPU smoke test, lower `--d-model`, `--layers`, `--experts`, `--expert-dim`, `--seq-len`, and `--batch-size` as needed while preserving valid head dimensions.

Resume with the same architecture settings:

```bash
python -m library.foundation_models.hybrid_moe_lm train --data training-data/hybrid-vi --resume artifacts/hybrid-moe/checkpoint.pt --output artifacts/hybrid-moe/checkpoint.pt --steps 100
```

Checkpoint saves include model identity, schema, config, weights, optimizer state and training metadata. Loading checks the exact Hybrid model identity and strict state-dict shapes. A checkpoint from OM-0 is rejected.

## Status and inference

```bash
python -m library.foundation_models.hybrid_moe_lm status --checkpoint artifacts/hybrid-moe/checkpoint.pt
python -m library.foundation_models.hybrid_moe_lm serve --checkpoint artifacts/hybrid-moe/checkpoint.pt --port 8770 --device auto
```

The server binds only to `127.0.0.1`, exposes `/health`, `/v1/models` and `/v1/chat/completions`, and has bounded request sizes. It is a local development server, not an authenticated multi-user production endpoint.

## ModelProviderRouter

Register the adapter in the host process:

```js
import {ModelProviderRouter} from "../data_and_model_adapters/model_provider_router/router.js";
import {createHybridMoEProvider} from "../data_and_model_adapters/model_provider_router/hybrid-moe-provider.js";

const router = new ModelProviderRouter({providers:[createHybridMoEProvider()]});
const generated = await router.invoke(
  {systemPrompt:"Answer in Vietnamese.",prompt:"Giải thích mạng nơ-ron."},
  {operation:"generate-text",model:"openmind-om0-hybrid-moe",requiredCapabilities:["text-generation"]}
);
```

The adapter uses the existing OpenAI-compatible transport and fixed Hybrid model identity. The existing GenerativeAI service can consume the same router contract. The host must inject/register this provider into the router used by the Generative Runtime; a separate server process does not silently change the already-running Runtime configuration.

## What is and is not complete

Implemented in source: model architecture, training loop, isolated checkpoint save/load, status inspection, local inference server, ModelProviderRouter adapter and unit tests.

Not yet evidenced: a completed training run on a real reviewed Vietnamese corpus, quality benchmarks, long-context/KV-cache optimization, distributed training, quantization, production authentication/rate limiting, and end-to-end wiring into the deployed Generative Runtime. The first three require actual data/hardware and recorded results. Never label the model trained or production-ready before those gates pass.
