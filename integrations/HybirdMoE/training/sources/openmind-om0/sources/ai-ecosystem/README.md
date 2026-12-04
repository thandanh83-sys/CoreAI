# AI Ecosystem — Upstream Source Collection

This directory pins **37 upstream repositories** from the AI resource list. The repository content is stored as Git submodules at exact commits, not copied into OpenMind's own source tree. Initialize them when you need to inspect or work with a source:

~~~bash
git submodule update --init --recursive
~~~

For a fresh checkout:

~~~bash
git clone --recurse-submodules https://github.com/thandanh83-sys/OpenMind.git
~~~

All new submodules are configured as shallow references to reduce unnecessary Git history downloads. The gitlink still pins the exact commit recorded in SOURCE_IMPORT.json.

## Selective initialization

The AI Ecosystem contains 37 shallow submodules. Do not initialize every source automatically. Select only the resources required for the current task:

~~~bash
# RAG references
git submodule update --init \
  sources/ai-ecosystem/retrieval/piragi \
  sources/ai-ecosystem/retrieval/semantixrag

# Multimodal and speech references
git submodule update --init \
  sources/ai-ecosystem/multimodal/qwen3-omni \
  sources/ai-ecosystem/multimodal/longcat-flash-omni \
  sources/ai-ecosystem/speech/fun-asr \
  sources/ai-ecosystem/speech/fun-cosyvoice3
~~~

Large repositories such as Captain (~130 MB of tracked blobs), vLLM-Omni (~131 MB), VibeX (~72 MB), and Mistral Vibe (~54 MB) should be initialized separately only when they are being studied. These are source-tree sizes, not model-weight sizes.

## Source groups

| Group | Upstream sources | Intended research use |
|---|---|---|
| Orchestration | CrewAI, Coagent, Stirrup, LightAgent, AI Maestro, MS-Agent, Captain, VibeX, BeeAI Framework | Agent roles, task delegation, distributed workflows and lightweight harness design |
| Multimodal | MiniCPM-o 4.5, Qwen2.5-Omni, LLaVA-OneVision-2, InteractiveOmni, Qwen3-Omni, LongCat-Flash-Omni, Ming | Multimodal input normalization, vision/audio/video understanding and model backend seams |
| Retrieval | LightRAG, LEANN, haiku.rag, piragi, SemantixRAG, Vi-RAG, DeepRepo | Graph RAG, on-device retrieval, hybrid search and document citations |
| Coding | StarCoder2, Code World Model, Stable-DiffCoder, Mistral Vibe CLI, DeepCode | Code model interfaces, execution-trace reasoning and diffusion-based code modeling |
| Speech | Omnilingual ASR, VibeVoice, Moonshine, VoxCPM2, Fun-CosyVoice3, WhisperSpeech, Vocal, Fun-ASR, Chatterbox, Fun-Audio-Chat | Multilingual, long-form, streaming and on-device speech recognition |
| Model serving | vLLM-Omni | Omni-modal inference serving and runtime scheduling |
| Robotics architecture | OM1 (OpenMind) | Modular robot runtime, sensor/hardware plugins, LLM/VLM endpoints and robotics middleware |
| Agent harnesses | OxyGent, selectools, deepagents, OpenHarness, HarnessX, python-agent-harness, akincenk/agent-harness, GitPilot MCP | Modular tool/model/agent composition, guardrails, audit and harness patterns |

## Before reuse

- A submodule is an upstream source reference, **not an enabled OpenMind component**.
- No model checkpoints, weights, datasets, Docker images or runtime dependencies are included by this import.
- Model artifacts can have different terms from the code repository. Review each model card and dataset license independently.
- Coagent and VibeX use AGPL-family licenses. Review their obligations before copying, modifying or distributing derivatives.
- Code World Model's software repository is BSD-3-Clause, while its model weights use a separate CWM License.
- Moonshine's LICENSE identifies exceptions for certain legacy non-streaming non-English models and third-party TTS/G2P assets.
- Qwen3-Coder-Next, OpenOmni, SoTaNa and OmniNoval are held as metadata-only because source licensing could not be confirmed. Vocal uses SSPL-1.0 (source-available, not OSI-approved open source), so it is pinned for review only.
- The exact upstream URL, branch, commit, tree SHA, license note and OpenMind mapping are recorded in SOURCE_IMPORT.json. AI Maestro, Captain, vLLM-Omni, VibeX and Mistral Vibe contain large tracked source trees; initialize them selectively when needed.

## Not yet mirrored

Mangaba AI, Quivr, StarCoder 3 and Rumble-2-Flash remain reference-only because their canonical source repository or code release could not be verified. OpenOmni and SoTaNa have official repositories but remain metadata-only pending license clarification. Qwen3-Coder-Next is also metadata-only. InteractiveOmni is now pinned at its verified official repository. See the source review for the individual decisions.

## OpenMind boundary

The code in this directory is not scanned or executed by the component registry. Only reviewed, adapted code with a component manifest, contract, tests and provenance mapping may move into library/.


## Newly added source references — 2026-11-30

- **Orchestration:** BeeAI Framework (Apache-2.0).
- **Multimodal:** Ming (MIT repository code; model artifact terms separate).
- **Retrieval:** Vi-RAG (MIT; owner/canonical-source discrepancy noted) and DeepRepo (MIT; early-stage reference).
- **Coding:** DeepCode (MIT; PaperBench results are task-specific, not a universal coding ranking).
- **Speech:** Chatterbox (MIT repository code; Turbo example present) and Fun-Audio-Chat (Apache-2.0).
- **Agent harnesses:** python-agent-harness (MIT), akincenk/agent-harness (MIT) and GitPilot MCP (Apache-2.0; experimental reference).
- **Robotics:** OpenMind/OM1 (MIT, archived upstream); architecture reference only.

All additions are pinned to exact commits. They remain research references, not active OpenMind components. Anemoi and the OpenCode Hermes repository are recorded as metadata-only because no repository-root license was verified.
