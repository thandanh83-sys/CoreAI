# AI Ecosystem — Upstream Source Collection

This directory pins **18 upstream repositories** from the AI resource list. The repository content is stored as Git submodules at exact commits, not copied into OpenMind's own source tree. Initialize them when you need to inspect or work with a source:

~~~bash
git submodule update --init --recursive
~~~

For a fresh checkout:

~~~bash
git clone --recurse-submodules https://github.com/thandanh83-sys/OpenMind.git
~~~

All new submodules are configured as shallow references to reduce unnecessary Git history downloads. The gitlink still pins the exact commit recorded in SOURCE_IMPORT.json.

## Source groups

| Group | Upstream sources | Intended research use |
|---|---|---|
| Orchestration | CrewAI, Coagent, Stirrup | Agent roles, task delegation, distributed workflows and lightweight harness design |
| Multimodal | MiniCPM-o 4.5, Qwen2.5-Omni, LLaVA-OneVision-2 | Multimodal input normalization, vision/audio/video understanding and model backend seams |
| Retrieval | LightRAG, LEANN, haiku.rag | Graph RAG, on-device retrieval, hybrid search and document citations |
| Coding | StarCoder2, Code World Model, Stable-DiffCoder | Code model interfaces, execution-trace reasoning and diffusion-based code modeling |
| Speech | Omnilingual ASR, VibeVoice, Moonshine | Multilingual, long-form, streaming and on-device speech recognition |
| Agent harnesses | OxyGent, selectools, deepagents | Modular tool/model/agent composition, guardrails, audit and harness patterns |

## Before reuse

- A submodule is an upstream source reference, **not an enabled OpenMind component**.
- No model checkpoints, weights, datasets, Docker images or runtime dependencies are included by this import.
- Model artifacts can have different terms from the code repository. Review each model card and dataset license independently.
- Coagent is AGPL-3.0. Review its obligations before copying or distributing derivatives.
- Code World Model's software repository is BSD-3-Clause, while its model weights use a separate CWM License.
- Moonshine's LICENSE identifies exceptions for certain legacy non-streaming non-English models and third-party TTS/G2P assets.
- Qwen3-Coder-Next is held as metadata-only because no explicit repository license was found in the inspected upstream repository.
- The exact upstream URL, branch, commit, tree SHA, license note and OpenMind mapping are recorded in SOURCE_IMPORT.json.

## Not yet mirrored

Mangaba AI, InteractiveOmni, Quivr, StarCoder 3 and Rumble-2-Flash remain reference-only because the canonical source repository could not be verified or, for Rumble-2-Flash, only a model announcement was verified. Qwen3-Coder-Next has an official repository but is not pinned pending license clarification. See the source review for the individual decisions.

## OpenMind boundary

The code in this directory is not scanned or executed by the component registry. Only reviewed, adapted code with a component manifest, contract, tests and provenance mapping may move into library/.
