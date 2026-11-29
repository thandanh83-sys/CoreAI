# AI Ecosystem — Source Review and Import Record

**Review date:** 2026-11-30  
**Scope:** The 24 distinct projects named across the six groups supplied for OpenMind.  
**Result:** 18 pinned Git submodules, 1 official repository held metadata-only pending license clarification, and 5 projects held as reference-only/unverified. No model weights, datasets, dependencies or runtime services were installed.

## Import boundary

The new content is limited to source references, provenance and catalog records. No HTML, CSS, JavaScript website shell, page structure or website behavior was changed. No component was created or enabled in library/. A gitlink only makes the upstream source reproducible at its pinned commit; it does not mean OpenMind has integrated or executed that project.

All 18 submodules are shallow references to reduce history download. The exact source commit remains pinned in the gitlink and in sources/ai-ecosystem/SOURCE_IMPORT.json. Initialize their source trees with:

~~~bash
git submodule update --init --recursive
~~~

The source commits were resolved from each upstream default branch on 2026-11-30. Branch tips can advance later; the current OpenMind pin remains reproducible until intentionally updated.

## Pinned upstream repositories

| Project | Upstream repository | Pinned source license | OpenMind research mapping |
|---|---|---|---|
| CrewAI | [crewAIInc/crewAI](https://github.com/crewAIInc/crewAI) | MIT | Agent roles, task delegation, tool routing and multi-agent coordination for HostAgent / WorkflowGraphEngine |
| Coagent | [OpenCSGs/coagent](https://github.com/OpenCSGs/coagent) | AGPL-3.0 | Distributed agent topologies, local/HTTP/NATS runtime and handoffs |
| Stirrup | [ArtificialAnalysis/Stirrup](https://github.com/ArtificialAnalysis/Stirrup) | MIT | Lightweight harness, tool lifecycle, context management, MCP and human-in-the-loop |
| MiniCPM-o 4.5 | [OpenBMB/MiniCPM-V](https://github.com/OpenBMB/MiniCPM-V) | Apache-2.0 | Full-duplex multimodal processing; upstream MiniCPM-V README currently lists MiniCPM-o 4.5 |
| Qwen2.5-Omni | [QwenLM/Qwen2.5-Omni](https://github.com/QwenLM/Qwen2.5-Omni) | Apache-2.0 | Text/image/audio/video model backend and streaming output; pinned upstream commit date is 2025-06-12 |
| LLaVA-OneVision-2 | [EvolvingLMMs-Lab/LLaVA-OneVision-2.5](https://github.com/EvolvingLMMs-Lab/LLaVA-OneVision-2.5) | Apache-2.0 | Vision-language, image/video understanding, spatial reasoning and training pipeline; upstream repo identity now uses the 2.5 name |
| LightRAG | [HKUDS/LightRAG](https://github.com/HKUDS/LightRAG) | MIT | Graph RAG, entity/relation retrieval, chunking and reranking |
| LEANN | [StarTrail-org/LEANN](https://github.com/StarTrail-org/LEANN) | MIT | On-device retrieval, compact indexes and local privacy boundary |
| haiku.rag | [ggozad/haiku.rag](https://github.com/ggozad/haiku.rag) | MIT | Local document RAG, hybrid retrieval, reranking and page/section citations |
| StarCoder 2 | [bigcode-project/starcoder2](https://github.com/bigcode-project/starcoder2) | Apache-2.0 | Code-model reference and evaluation patterns for a future Code Agent |
| Code World Model | [facebookresearch/cwm](https://github.com/facebookresearch/cwm) | BSD-3-Clause for software | Execution-trace reasoning and code-world modeling; weights carry a separate CWM License |
| Stable-DiffCoder | [ByteDance-Seed/Stable-DiffCoder](https://github.com/ByteDance-Seed/Stable-DiffCoder) | MIT | Diffusion-based code modeling and editing |
| Omnilingual ASR | [facebookresearch/omnilingual-asr](https://github.com/facebookresearch/omnilingual-asr) | Apache-2.0 | Multilingual ASR; upstream README states code and model suite use Apache-2.0 |
| VibeVoice / VibeVoice-ASR | [microsoft/VibeVoice](https://github.com/microsoft/VibeVoice) | MIT for repository code | Long-form, diarized and streaming ASR research |
| Moonshine | [moonshine-ai/moonshine](https://github.com/moonshine-ai/moonshine) | MIT for code, with model exceptions in upstream LICENSE | Real-time and on-device ASR, voice commands and multi-platform inference |
| OxyGent | [jd-opensource/OxyGent](https://github.com/jd-opensource/OxyGent) | Apache-2.0 | Modular Oxy abstractions, observability and multi-agent composition |
| selectools | [johnnichev/selectools](https://github.com/johnnichev/selectools) | Apache-2.0 | Guardrails, audit logging, cost tracking and hybrid RAG |
| deepagents | [langchain-ai/deepagents](https://github.com/langchain-ai/deepagents) | MIT | Lightweight agent harness, tools, instructions and middleware patterns |

### License and artifact notes

- **Coagent:** AGPL-3.0 is materially different from permissive MIT/Apache licenses. Do not copy code into OpenMind's distributable library without reviewing the applicable obligations.
- **Code World Model:** the repository LICENSE covers software under BSD-3-Clause; the upstream model card identifies a separate CWM License for the weights. Only the code repository is pinned.
- **Moonshine:** the upstream LICENSE distinguishes MIT-default models from certain legacy non-streaming non-English checkpoints under the Moonshine Community License. TTS/G2P data also carries separate terms.
- **Qwen2.5-Omni:** the currently pinned repository is an older, stable reference (default-branch commit dated 2025-06-12), not a claim that it is the newest multimodal model.
- **LLaVA-OneVision:** the requested 2.0 repository now resolves to the canonical LLaVA-OneVision-2.5 repository. The pinned README links both 2.0 and 2.5 model lines.
- **Model weights and datasets:** none were downloaded. Code-repository license metadata does not automatically grant rights to every linked checkpoint, dataset, hosted demo, or third-party artifact.

## Metadata-only and unresolved sources

| User-listed project | Reference | Decision |
|---|---|---|
| Qwen3-Coder-Next | [QwenLM/Qwen3-Coder](https://github.com/QwenLM/Qwen3-Coder) | Official repository identified, but no LICENSE file or SPDX license metadata was found during review. Kept metadata-only; do not redistribute or integrate source until licensing is clarified. |
| Mangaba AI | No canonical repository verified | No submodule created. The name and feature description alone were insufficient to identify the authoritative upstream. |
| InteractiveOmni (SenseTime) | No canonical repository/model card verified | No submodule created. Need an authoritative upstream reference before import. |
| Quivr | [Official documentation](https://core.quivr.com/en/stable/) | Documentation retained as a UX reference only. The second-brain project repository was not verified; no same-name repository was substituted. |
| StarCoder 3 | No official repository/release verified | StarCoder2 is pinned. StarCoder3 is not represented as a verified model or capability. |
| Rumble-2-Flash | [Hugging Face announcement](https://github.com/huggingface/blog/blob/main/rumble-2-flash.md) | Model-announcement reference only. The announcement describes an Apache-2.0 model, but no standalone official GitHub source repository was verified; weights were not downloaded. |

## Integration decisions for OpenMind

The mapping is research direction, not implementation status:

1. **Agent orchestration:** compare CrewAI, Coagent and Stirrup patterns against AgentRegistry, HostAgent and WorkflowGraphEngine. Keep host permission checks and OpenMind contracts authoritative.
2. **Multimodal normalization:** compare MiniCPM-o, Qwen2.5-Omni and LLaVA-OneVision with a modality-neutral request envelope. Do not make model-specific payload formats leak into core components.
3. **Knowledge/RAG:** compare LightRAG, LEANN and haiku.rag against LocalTextSearch, KnowledgeGraph, VectorSimilarityIndex and UnifiedMemory. Keep evidence spans and citations as first-class data.
4. **Coding:** use StarCoder2, CWM and Stable-DiffCoder as model/research references. Qwen3-Coder-Next remains blocked on source-license verification. Code execution must remain behind an explicit sandbox and policy boundary.
5. **Speech:** compare Omnilingual ASR, VibeVoice and Moonshine for language coverage, long-form transcription, streaming and local inference. Check model-artifact terms separately.
6. **Harness/governance:** compare OxyGent, selectools and deepagents with OpenMind's existing governance, audit and orchestration components. No source framework is trusted as a security boundary by default.

## What this import does not claim

- It does not claim any of the 18 projects is an enabled OpenMind component.
- It does not install Python/Node dependencies, launch a model, provision credentials or expose a service.
- It does not download model checkpoints, training datasets, Docker images or model caches.
- It does not automatically merge upstream source code into library/.
- It does not validate upstream security for production use.

A source may move from sources/ into library/ only after code review, a component manifest, explicit input/output contract, license review, tests, security boundary review and provenance mapping are in place.
