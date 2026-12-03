# OpenMind Intelligence Architecture

## Core decision

OpenMind is one text-oriented AI system, not a collection of independent agents, bots or specialist models.

- **Generative intelligence:** one local `openmind-om0` model inside one `OpenMindMaster`.
- **Capabilities:** deterministic operations with narrow inputs/outputs, such as calculations, retrieval, validation and approved local tools.
- **Knowledge and memory:** data services used by the same core; they do not create their own model sessions.
- **Skills and Prompts:** instruction/reference material, not autonomous workers.
- **Agent and bot profiles:** metadata or deterministic tool descriptions only. Task-bot execution is frozen.

## Capability rules

1. Only the canonical OM-0 model may perform generative reasoning in the runtime.
2. No secondary Master, bot session, specialist AI, model ensemble or model fallback is permitted.
3. Multiple deterministic tools may be called for one request; their outputs return to the same shared context and one core.
4. Tools cannot create model clients, separate conversations or user-facing final answers.
5. Tool outputs are evidence/results, not permission. Side effects require host authorization, approval and HostAgent mediation.
6. Missing or disabled capabilities return explicit unavailable/unsupported results.

## Frozen modalities

Audio, image and video are **FROZEN**. No speech recognition/synthesis, image understanding/generation, image OCR or video analysis is active or may be enabled through separate adapters. Existing modality registries and experiments are reference-only.

## Readiness

OM-0 currently has source code and a training pipeline, but no trained general-purpose checkpoint in the repository. One-core architecture does not mean the model is already capable of every task. Quality claims require trained weights, held-out Vietnamese/multilingual benchmarks, coding/reasoning evaluation, safety tests and offline deployment verification.

See [Single Intelligence Architecture](SINGLE_INTELLIGENCE_ARCHITECTURE.md) for the normative design.
