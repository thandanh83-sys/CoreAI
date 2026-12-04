# Third-party model references and published checkpoints

This directory separates upstream model references from binary checkpoints mirrored into this repository.

## Batch 1 — reasoning checkpoint: uploaded

**DeepSeek-R1-0528-Qwen3-8B Q4_K_M (GGUF)**

- Size: 5,027,782,720 bytes.
- Stored as three Git LFS binary objects.
- SHA-256 of the reassembled GGUF: `713d3a7a93f306763a6de2b5e9f9350e3aeee3bbfe8c3ee0066b61939feaa332`.
- [Successful upload workflow](https://github.com/thandanh83-sys/HybirdMoE/actions/runs/47246947314).
- [Checkpoint documentation and restore instructions](published-checkpoints/README.md).

## Batch 2 — instruction and tool-use checkpoint: uploaded

**Qwen3-4B-Instruct-2507 Q4_K_M (GGUF)**

- Size: 2,497,281,120 bytes.
- Stored as two Git LFS binary objects.
- SHA-256 of the reassembled GGUF: `3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597`.
- [Successful upload workflow](https://github.com/thandanh83-sys/HybirdMoE/actions/runs/47247812321).
- Publisher card describes improvements in instruction following, coding and tool use, and recommends Qwen-Agent.
- This is a non-thinking model; use batch 1 for dedicated reasoning.

## Live web search

Internet search is a capability of the Agent tool layer, not a model checkpoint. The local SearXNG + MCP implementation is in `infra/searxng/`, `tools/web_search_mcp.py` and `config/qwen_agent_mcp.example.json`. See [local web search setup](../docs/LOCAL_WEB_SEARCH.md).

SearXNG is configured for strict safe search and bound to localhost. Search queries are sent to its configured search engines. Model inference continues locally without a hosted inference API.

## Frozen model catalogue

The frozen catalogue contains 20 external model references, representing approximately 17.41 TB of recorded snapshots. Those are not all required for the first local agent and are not being bulk-downloaded. The 6 dataset references remain external too.

## Rights

Keep upstream attribution and license notices with every mirrored artifact. A private repository does not grant additional rights to redistribute third-party weights. Review applicable model and base-model terms before making the repository public.


## Local inference

Use [the local GGUF inference guide](../docs/LOCAL_MODEL_INFERENCE.md) to restore and run either published checkpoint without a hosted inference API.
