# HybirdMoE Core

This is the project's first-party experimental language-model implementation. The architecture is authored for this repository; it is not a relabelled third-party model or checkpoint.

## Architecture

- Decoder-only causal Transformer with learned token and position embeddings.
- Pre-normalized causal self-attention using PyTorch scaled-dot-product attention.
- Sparse token-level top-k MoE routing with independent SwiGLU experts.
- Auxiliary router load-balancing loss.
- Byte-level UTF-8 representation: byte IDs 0-255, BOS 256, EOS 257.

The byte vocabulary keeps the baseline self-contained. It is not a replacement for a production tokenizer and may be inefficient for natural-language training.

## Install and test

    pip install -r core/requirements.txt
    python -m pytest core/tests -q

## Train

Use a UTF-8 .txt or .md file, or JSONL with one object per line containing at least one string field named text, content, prompt, or completion.

    python -m core.train --data path/to/corpus.txt --epochs 1 --output runs/experiment-001

The trainer supports CPU or CUDA, sequence windows, batch size, gradient accumulation, optional step limits and checkpoint resume. It saves checkpoints locally, never to GitHub. Review the full source and corpus rights before using private or third-party data.

## Sample

    python -m core.sample --checkpoint runs/experiment-001/final.pt --prompt "Explain a transformer"

## Configuration

The default config is core/config.json. Reduce hidden_size, num_layers, expert_hidden_size and max_seq_len for a smoke test or constrained hardware. All config fields are validated before the model is built.

## Limitations

The baseline is not a frontier model, not pretrained, and not a verified reasoning system. The default architecture is a small research starting point. It has no tokenizer training, distributed trainer, evaluation harness, serving API, safety tuning, or production-ready dataset pipeline. Training quality depends on the dataset, sequence packing, compute, optimizer schedule, and evaluation. A successful test or short run only verifies that the code path executes.
