# DeepSeek-R1-Distill-Qwen-1.5B checkpoint

- Upstream: https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B
- Pinned revision: ad9f0ae0864d7fbcd1cd905e3c6c5b069cc8b562
- License: MIT (upstream LICENSE is preserved beside this file)
- Original file: model.safetensors
- Original bytes: 3554214621
- Original SHA-256: 58858233513d76b8703e72eed6ce16807b523328188e13329257fb9594462945
- Storage: three Git LFS chunks, each below the 2 GB per-object limit.

Restore from this directory by concatenating the chunks in lexical order:

    cat model.safetensors.part-* > model.safetensors
    echo "58858233513d76b8703e72eed6ce16807b523328188e13329257fb9594462945  model.safetensors" | sha256sum -c -

The split files are storage chunks, not independently loadable model shards.
