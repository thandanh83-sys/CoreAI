# HYBIRD MoE

**HYBIRD MoE** is our local-first AI system project. Its goal is to build a self-hosted language and reasoning assistant that can generate text, understand instructions, solve multi-step problems, and use external tools without depending on a hosted LLM inference API.

The name **HYBIRD MoE** is the identity of this project. The current implementation combines two independently published specialist checkpoints; it is **not yet a newly trained, merged, or sparse Mixture-of-Experts model**. Upstream model names, licenses, revisions, and provenance remain documented accurately.

## HYBIRD MoE at a glance

| HYBIRD component | Current implementation | Responsibility |
|---|---|---|
| **HYBIRD Language Core** | Qwen3-4B-Instruct-2507 Q4_K_M | Instruction following, conversation, text generation, multilingual use, and tool-oriented responses |
| **HYBIRD Reasoning Core** | DeepSeek-R1-0528-Qwen3-8B Q4_K_M | Deliberate multi-step reasoning and problem solving |
| **HYBIRD Local Runtime** | Python llama.cpp binding and local GGUF runner | Load and run one selected model locally |
| **HYBIRD Web Research** | Self-hosted SearXNG + MCP adapter | Search the live web and retrieve public pages |
| **HYBIRD Language Evaluation** | English/Vietnamese test guide | Smoke-test text generation, Latin letters, Vietnamese diacritics, and mixed-language output |

## Core checkpoints stored on main

Both checkpoint payloads are stored as Git LFS parts on the `main` branch. They are restored into complete GGUF files before inference.

| HYBIRD role | Upstream checkpoint | Format | Exact size |
|---|---|---|---:|
| Reasoning Core | DeepSeek-R1-0528-Qwen3-8B Q4_K_M | GGUF | 5,027,782,720 bytes |
| Language Core | Qwen3-4B-Instruct-2507 Q4_K_M | GGUF | 2,497,281,120 bytes |
| **Total** | **2 checkpoints** | | **7,525,063,840 bytes** |

The upstream identities are retained because these are published models used by HYBIRD MoE, not weights trained from scratch by this project. Each checkpoint directory includes source revisions, manifests, checksums, license notices, and restore instructions.

## Restore the HYBIRD cores

Run from the repository root:

```bash
python tools/restore_gguf_checkpoint.py --checkpoint-dir weights/published-checkpoints/deepseek-r1-0528-qwen3-8b-q4_k_m --output ./models/HYBIRD-Reasoning-Core.gguf

python tools/restore_gguf_checkpoint.py --checkpoint-dir weights/published-checkpoints/qwen3-4b-instruct-2507-q4_k_m --output ./models/HYBIRD-Language-Core.gguf
```

Install the local runtime:

```bash
python -m pip install -r tools/requirements-gguf-inference.txt
```

Run either core with `tools/run_local_gguf.py`. Detailed steps and hardware notes are in [HYBIRD Local Runtime](docs/LOCAL_MODEL_INFERENCE.md). The runner loads one model per invocation; a multi-model router is not yet claimed to be implemented.

## HYBIRD Web Research

The optional web research layer is separate from the model weights:

- `infra/searxng/` — local SearXNG Docker configuration.
- `tools/web_search_mcp.py` — MCP tools for web search and public-page reading.
- `config/qwen_agent_mcp.example.json` — example MCP host configuration.
- [HYBIRD Web Research setup](docs/LOCAL_WEB_SEARCH.md).

The search service must be started on the user's computer and requires Internet access. Search queries are forwarded to configured search engines. Local LLM inference itself does not require a hosted inference API.

## Language coverage

The current language-generation checkpoint is Qwen3-4B-Instruct-2507. The project includes prompts for checking English text, Vietnamese text with diacritics, alphabet output, and mixed-language explanations. These are qualitative smoke tests, not proof of exhaustive language coverage or a formal benchmark. See [HYBIRD Language Support](docs/EN_VI_LANGUAGE_SUPPORT.md).

## Repository contents and provenance

- 18 of the 19 previously pinned source repositories were converted from submodule gitlinks into ordinary files under their existing folders.
- Vendored source folders include `HYBIRDMOE_SOURCE_PROVENANCE.json` receipts with original repository and pinned commit information.
- `weights/reasoning/primary-deepseek-r1-distill-qwen-1.5b` remains an upstream gitlink, not a locally mirrored checkpoint.
- The GLM-5 source folder contains 21 of 22 files from its pinned snapshot; the omitted image is recorded in its receipt.
- OpenMind OM-0's receipt records 76 nested submodule gitlinks; those nested repositories were not recursively copied.
- The frozen catalogue records 20 model sources (approximately 17.41 TB) and 6 dataset sources (approximately 2.77 TB, with four dataset totals only lower bounds). These are references, not additional checkpoint binaries stored by HYBIRD MoE.

## Current boundaries and next engineering work

The repository currently provides two local GGUF checkpoints, a single-model local runner, a configured SearXNG/MCP search layer, and language smoke-test guidance. The following are future engineering tasks, not completed features:

1. HYBIRD Model Router to select the language or reasoning core.
2. Agent orchestration that actually connects the selected model to MCP tools.
3. Persistent conversation memory with user-controlled storage.
4. Retrieval-augmented generation (RAG) for project documents.
5. Repeatable English/Vietnamese evaluation and regression tests.
6. A local API and user interface.
7. Hardware-specific performance, resource, and reliability testing.

## Rights and attribution

HYBIRD MoE is the project identity; it does not transfer ownership of upstream models, source code, or datasets. Preserve upstream names, licenses, notices, revisions, and provenance. Review all applicable model and base-model terms before redistribution or public release.
