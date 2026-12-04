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


## 2026-11-30 — Additional orchestration, multimodal and harness sources

### Newly pinned repositories

| Source | Canonical repository | License | Upstream inventory | OpenMind mapping |
|---|---|---|---|---|
| LightAgent | [wanxingai/LightAgent](https://github.com/wanxingai/LightAgent) | Apache-2.0 | 391 entries; 5.40 MB tracked blobs | Lightweight harness, API-derived tools, self-correction and LightSwarm patterns |
| AI Maestro | [23blocks-OS/ai-maestro](https://github.com/23blocks-OS/ai-maestro) | MIT | 2,912 entries; 337.01 MB tracked blobs | High-level agent/process orchestration, skills, messaging and multi-machine mesh |
| MS-Agent | [modelscope/ms-agent](https://github.com/modelscope/ms-agent) | Apache-2.0 | 2,232 entries; 65.44 MB tracked blobs | Long-horizon tasks, context/memory separation, skill evolution and CLI/TUI/WebUI |
| InteractiveOmni | [OpenSenseNova/InteractiveOmni](https://github.com/OpenSenseNova/InteractiveOmni) | MIT | 13 entries; 4.41 MB tracked blobs | Multi-turn audio-visual omni-modal dialogue and text/speech streams |
| OpenHarness | [HKUDS/OpenHarness](https://github.com/HKUDS/OpenHarness) | MIT | 582 entries; 12.54 MB tracked blobs | Skills, tools, hooks, subagents, context compression and permission/approval design |

The LightAgent URL supplied as `wxai-space/LightAgent` resolves to the canonical `wanxingai/LightAgent` repository. Each newly pinned source is set to its exact default-branch commit resolved during this review, with shallow history enabled.

### Existing sources reused rather than duplicated

The supplied clone commands also included LightRAG, Code World Model (CWM) and VibeVoice. These were already pinned in the previous AI Ecosystem import, so no duplicate copy or second submodule was created:

- LightRAG: `sources/ai-ecosystem/retrieval/lightrag`
- CWM: `sources/ai-ecosystem/coding/cwm`
- VibeVoice: `sources/ai-ecosystem/speech/vibevoice`

### Sources retained as metadata-only

| Source | Result | Decision |
|---|---|---|
| Mangaba AI | `https://github.com/Mangaba-ai/mangaba_ai` returned HTTP 404 | No submodule; waiting for a valid canonical upstream URL |
| OpenOmni | [RainBowLuoCS/OpenOmni](https://github.com/RainBowLuoCS/OpenOmni) exists, but no LICENSE file was found at the checked repository root | Metadata only pending source and model licensing review |
| SoTaNa | [DeepSoftwareAnalytics/SoTaNa](https://github.com/DeepSoftwareAnalytics/SoTaNa) exists, but no LICENSE file was found at the checked repository root | Metadata only pending source licensing review |

InteractiveOmni was previously unresolved and has now moved into the pinned set because its official repository and MIT license were verified.

### Import boundary and integration decision

- The five additions increase the pinned AI Ecosystem collection from 18 to 23 submodules.
- AI Maestro has approximately 337 MB of tracked Git content. It is configured as a shallow submodule and should be initialized selectively rather than downloaded with every source.
- No model checkpoints, weights, training datasets, runtime dependencies or credentials were downloaded or installed.
- No component was enabled in `library/`. A source reference is not a runtime component.
- The supplied LightRAG component sample is an integration sketch only. Its sample runtime entrypoint does not itself provide an OpenMind adapter, host contract or tested implementation.
- LightRAG and VibeVoice remain priority candidates for future component adaptation after API, dependency, evidence/citation, streaming and security reviews.
- The existing website presentation files were not changed.


## 2026-11-30 — Further source expansion: orchestration, multimodal, RAG, coding and speech

### Newly pinned sources

| Source | Canonical repository | License | Tracked upstream tree | OpenMind mapping |
|---|---|---|---|---|
| Captain (formerly Captain Claw) | [kstevica/captain-claw](https://github.com/kstevica/captain-claw) | MIT | 3,707 entries; 130.52 MB | Multi-agent orchestration, approval gates, resumable tasks, retries and audit patterns |
| VibeX | [vibex-ai/vibex](https://github.com/vibex-ai/vibex) | AGPL-3.0-or-later | 2,122 entries; 72.31 MB | Local-first agent workbench, ACP transport, child-agent delegation and approval controls |
| Qwen3-Omni | [QwenLM/Qwen3-Omni](https://github.com/QwenLM/Qwen3-Omni) | Apache-2.0 | 34 entries; 43.13 MB | Omni-modal Thinker-Talker, streaming audio/video, text and speech output |
| LongCat-Flash-Omni | [meituan-longcat/LongCat-Flash-Omni](https://github.com/meituan-longcat/LongCat-Flash-Omni) | MIT | 43 entries; 9.49 MB | Real-time multimodal perception and speech reconstruction research |
| vLLM-Omni | [vllm-project/vllm-omni](https://github.com/vllm-project/vllm-omni) | Apache-2.0 | 7,869 entries; 131.33 MB | Multimodal inference serving and scheduler/runtime patterns |
| piragi | [hemanth/piragi](https://github.com/hemanth/piragi) | MIT | 407 entries; 7.19 MB | Async/sync RAG API, metadata filtering, vector-store adapters and optional graph retrieval |
| SemantixRAG | [SemantixRAG/SemantixRAG](https://github.com/SemantixRAG/SemantixRAG) | MIT | 83 entries; 0.24 MB | Local-first RAG, knowledge graph and multimodal extraction; verify maturity before adoption |
| Mistral Vibe | [mistralai/mistral-vibe](https://github.com/mistralai/mistral-vibe) | Apache-2.0 | 7,798 entries; 53.81 MB | Terminal coding agent, tool loop, permission prompts and approval flow |
| VoxCPM / VoxCPM2 | [OpenBMB/VoxCPM](https://github.com/OpenBMB/VoxCPM) | Apache-2.0 | 105 entries; 5.97 MB | Tokenizer-free multilingual TTS and expressive speech research |
| Fun-CosyVoice 3.0 | [QwenAudio/CosyVoice](https://github.com/QwenAudio/CosyVoice) | Apache-2.0 | 232 entries; 3.07 MB | Multilingual TTS, prosody and dialect/accent conditioning |
| WhisperSpeech | [WhisperSpeech/WhisperSpeech](https://github.com/WhisperSpeech/WhisperSpeech) | MIT | 93 entries; 14.22 MB | Token-based TTS pipeline and vocoder interfaces |
| Vocal | [niradler/vocal](https://github.com/niradler/vocal) | SSPL-1.0 | 291 entries; 3.91 MB | Self-hosted STT/TTS service API and model lifecycle; source-available, not OSI-approved open source |
| Fun-ASR | [QwenAudio/Fun-ASR](https://github.com/QwenAudio/Fun-ASR) | Apache-2.0 | 136 entries; 7.57 MB | Multilingual ASR, dialect coverage and serving interfaces |
| HarnessX | [datagol/agent-harness-x](https://github.com/datagol/agent-harness-x) | MIT | 259 entries; 3.09 MB | Provider-agnostic harness, typed tools, guardrails, sandbox backends, MCP and observability |

The Git trees above were recursively inspected and were not truncated. Submodules are shallow, pinned to exact commits and marked as research references only. Model checkpoints, voice datasets, training corpora and runtime dependencies were not downloaded.

### Reused sources — no duplicate submodules

- **MS-Agent:** `sources/ai-ecosystem/orchestration/ms-agent`
- **LightAgent:** `sources/ai-ecosystem/orchestration/lightagent`
- **AI Maestro:** `sources/ai-ecosystem/orchestration/ai-maestro`
- **InteractiveOmni:** `sources/ai-ecosystem/multimodal/interactiveomni`
- **LightRAG:** `sources/ai-ecosystem/retrieval/lightrag`
- **Code World Model:** `sources/ai-ecosystem/coding/cwm`
- **OpenHarness:** `sources/ai-ecosystem/agent-harness/openharness`

The supplied `openharness-ai/openharness` URL returned 404; the existing HKUDS/OpenHarness source is a distinct repository and is not represented as the same upstream.

### Metadata-only / unresolved sources

| Source | Verification result | Decision |
|---|---|---|
| OmniNova | The paper's source link resolves to [Superagentsys/OmniNoval](https://github.com/Superagentsys/OmniNoval), but the checked repository root has no LICENSE file | Metadata-only pending licensing clarification |
| LLMaven | No authoritative public repository matching the described A2A/MCP scientific-agent platform verified | Metadata only |
| Ming-Omni | No canonical source repository or model card verified | Metadata only |
| GENIE.AI | [Official documentation](https://genie-ai-7e342b.opensource.unicc.org/docs/get-started/welcome/) is available, but no canonical clone URL was identified in the inspected documentation | Documentation reference only |
| Devstral 2 / Small 2 | Official [Devstral 2](https://huggingface.co/mistralai/Devstral-2-123B-Instruct-2512) and [Devstral Small 2](https://huggingface.co/mistralai/Devstral-Small-2-24B-Instruct-2512) model cards are on Hugging Face; the code companion Mistral Vibe is pinned separately | Model-card reference only; no weights downloaded |
| Rust Coder | No authoritative public repository matching the described Rust project generator/API/MCP service verified | Metadata only |
| WhisperSpeech2 | The verified upstream is named WhisperSpeech; no separate version-2 repository/release verified | Original WhisperSpeech pinned; separate v2 label remains metadata-only |
| Chatterbox Turbo | [resemble-ai/chatterbox](https://github.com/resemble-ai/chatterbox) exists and is MIT-licensed, but its current README says it is retired research and does not verify a Turbo-specific source | Historical repository reference only; not pinned |
| openharness-ai/openharness | The exact supplied GitHub URL returned 404 | Existing HKUDS/OpenHarness source retained without conflating identities |
| orcakit-harness-agent | No canonical public repository verified | Metadata only |

### License and size cautions

- **VibeX:** AGPL-3.0-or-later; review copyleft obligations before copying or distributing derivatives.
- **Vocal:** SSPL-1.0; source-available but not an OSI-approved open-source license. Service-provider obligations require independent review. It is pinned only as a research reference.
- **Captain, vLLM-Omni, VibeX and Mistral Vibe** have large tracked source trees. Their submodules use shallow history, but initializing them still downloads the tracked files; select only when needed.
- **VoxCPM** currently points to a repository whose README documents VoxCPM2. Model weights and separately licensed datasets remain outside this import.
- **Fun-CosyVoice 3.0** is documented in the canonical QwenAudio/CosyVoice repository. Checkpoint weights have not been downloaded.
- **WhisperSpeech** is the original project; this import does not rename it to WhisperSpeech2.
- **Devstral** source code and model weights are separate: Mistral Vibe is the pinned CLI implementation; Devstral checkpoints remain model-card references only.

### Import boundary and integration state

- The pinned AI Ecosystem collection grows from 23 to **37 submodules**.
- No new component was created or enabled in `library/`; no component manifest was written for any upstream source.
- No model weights, checkpoints, datasets, credentials, package dependencies or runtime services were installed.
- The source import does not claim that the listed projects have been integrated into HostAgent, WorkflowGraphEngine, UnifiedMemory, KnowledgeGraph or Governance.
- Future adaptation requires a separate license review, adapter, explicit input/output contract, host permission boundary, tests and provenance mapping.
- No website HTML, CSS, JavaScript presentation or page navigation files were changed.


## Addendum — 2026-11-30: OM1 architecture and additional source candidates

This addendum supersedes earlier reference-only decisions for Ming and Chatterbox Turbo after the current upstream repositories and code licenses were rechecked. It does not change the research-only boundary.

### Newly pinned repositories

| Project | Exact upstream | License checked | OpenMind mapping / qualification |
|---|---|---|---|
| BeeAI Framework | [i-am-bee/beeai-framework](https://github.com/i-am-bee/beeai-framework) | Apache-2.0 | Python/TypeScript agent framework and interoperability patterns; no runtime activation |
| Ming | [inclusionAI/Ming](https://github.com/inclusionAI/Ming) | MIT (repository code) | Current README describes Ming-flash-omni 2.0; model/checkpoint terms are separate |
| DeepCode | [HKUDS/DeepCode](https://github.com/HKUDS/DeepCode) | MIT | Agentic coding harness and Paper-to-Code workflows; PaperBench scores are subset-specific and project-reported |
| Fun-Audio-Chat | [QwenAudio/Fun-Audio-Chat](https://github.com/QwenAudio/Fun-Audio-Chat) | Apache-2.0 | Audio-language interaction; third-party component and model terms remain separate |
| Chatterbox | [resemble-ai/chatterbox](https://github.com/resemble-ai/chatterbox) | MIT (repository code) | Current repository includes example_tts_turbo.py; model weights and voice data were not downloaded |
| python-agent-harness | [beacoder/python-agent-harness](https://github.com/beacoder/python-agent-harness) | MIT | Minimal terminal coding-agent workflow; PyPI provenance identifies this source repository |
| agent-harness | [akincenk/agent-harness](https://github.com/akincenk/agent-harness) | MIT | Loop budgets, guardrails, workspace-confined tools and sandbox patterns; self-reported tests are not a universal security guarantee |
| OM1 | [OpenMind/OM1](https://github.com/OpenMind/OM1) | MIT | Modular Go robotics runtime, plugin adapters and ROS2/Zenoh/CycloneDDS; upstream archived on 2026-11-14 |
| Vi-RAG | [QLong-polax/PBL_2025_Vi-RAG_framework](https://github.com/QLong-polax/PBL_2025_Vi-RAG_framework) | MIT | Vietnamese document RAG candidate; README points to a different owner path, so canonical ownership is not asserted |
| DeepRepo | [abhishek2432001/deeprepo](https://github.com/abhishek2432001/deeprepo) | MIT | Code-aware RAG, symbol graph and local retrieval; production-readiness and token-saving claims require independent evaluation |
| GitPilot MCP | [Divyanshu-hash/GitPilot-MCP](https://github.com/Divyanshu-hash/GitPilot-MCP) | Apache-2.0 | Issue-to-PR automation pattern; small early-stage project, not unattended production software |

All eleven gitlinks (including the two upgraded references, Ming and Chatterbox) are pinned to exact upstream commits in .gitmodules and SOURCE_IMPORT.json. They are shallow submodules. The overall AI Ecosystem now has **48 pinned submodules**.

### Metadata-only sources

- **Anemoi / Coral Protocol:** public source and paper identified, but no repository-root LICENSE was found. Retained as metadata-only; no submodule. The 52.73% GAIA result is a project/paper-reported result for the stated model configuration, not a universal benchmark ranking.
- **Hermes for OpenCode:** README describes 17 specialist agents, but no repository-root LICENSE was found. Retained as metadata-only.
- **OpenOmni, Devstral 2 and the other pre-existing reference-only entries** remain unchanged unless separately noted in SOURCE_IMPORT.json.

### OM1 architectural guidance for OpenMind

The pinned OM1 repository is an archived MIT-licensed reference, not an active upstream dependency. Its documented design supports modular Go components, plugin-based inputs and hardware connections, multiple model endpoints, ROS2/Zenoh/CycloneDDS and Prometheus/Grafana observability. See the dedicated [OM1 architecture reference](OM1_ARCHITECTURE_REFERENCE.md).

The Mode/Stage/Hook lifecycle is recorded there as a proposed OpenMind design mapping; it is not represented as a confirmed public OM1 API unless verified directly in source. OpenMind's core remains transport- and hardware-neutral; robotics middleware belongs behind optional edge adapters.

### Updated import boundary

- Reviewed projects: **65**; pinned AI Ecosystem submodules: **48**; metadata-only entries: **17**.
- Six entries require license clarification; no source submodule is created for those entries.
- No model weights, checkpoints, datasets, voice samples, credentials, package dependencies or runtime services were installed.
- No component was added to or enabled in library/.
- No HTML, CSS, JavaScript presentation, navigation or website behavior was changed.
