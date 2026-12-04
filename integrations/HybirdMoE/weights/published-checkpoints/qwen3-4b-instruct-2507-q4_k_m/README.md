# Qwen3-4B-Instruct-2507 — Batch 2

This is the local instruction-following and tool-routing model for HybirdMoE.
It complements the DeepSeek-R1-0528-Qwen3-8B reasoning checkpoint in batch 1.

- Model: Qwen3-4B-Instruct-2507
- Role: general instruction following, coding, agent control and tool calls
- Quantization: Q4_K_M
- Format/runtime: GGUF / llama.cpp
- Upstream GGUF size: 2,497,281,120 bytes
- Planned LFS split: two parts, each below 1.4 GB
- Quantized source: https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF
- Original publisher model: https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507
- Quantized revision: \`a06e946bb6b655725eafa393f4a9745d460374c9\`
- Original publisher revision: \`cdbee75f17c01a7cc42f958dc650907174af0554\`
- License: Apache-2.0; original license copied beside the checkpoint

## Role split

Qwen3-4B-Instruct-2507 is the non-thinking controller. The publisher reports
improvements in instruction following, logical reasoning, coding, tool usage
and agent benchmarks, and recommends Qwen-Agent for tool calls. It does not
emit explicit thinking blocks. Use batch 1's DeepSeek-R1 model for dedicated
reasoning, then let this model format instructions and dispatch tools.

A web-search tool must still be attached through the Agent runtime. No search
engine or Internet data is bundled inside this checkpoint.

## Restore

After cloning with Git LFS enabled and retrieving the LFS objects:

\`\`\`bash
python tools/restore_gguf_checkpoint.py \\
  --checkpoint-dir weights/published-checkpoints/qwen3-4b-instruct-2507-q4_k_m \\
  --output ./models/Qwen3-4B-Instruct-2507-Q4_K_M.gguf
\`\`\`

Local inference:

\`\`\`bash
llama-cli -m ./models/Qwen3-4B-Instruct-2507-Q4_K_M.gguf -p "Plan the next task and choose a tool." -c 8192
\`\`\`

The final checkpoint SHA-256 is recorded in \`manifest.json\` by the mirror job.
