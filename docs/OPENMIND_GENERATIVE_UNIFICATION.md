# OpenMind — Unified Single-Intelligence Runtime

**Canonical decision (2026-12-03): one AI core, one model, one shared context. Current product scope is text-only.**

This document supersedes older descriptions of Master Councils, specialist Masters, independent task bots, multimodal routing and multi-agent collaboration.

## Canonical request path

```text
Web / CLI / application ingress
             |
      Trusted principal
             |
 OpenMindGenerativeRuntime
             |
      One OpenMindMaster
             |
  One OM-0 model / conversation
             |
 Shared context, knowledge, memory
             |
 Deterministic capability tools
             |
 Policy / approval / HostAgent
             |
       One final response
```

## What is and is not an AI

The only generative model allowed in the canonical runtime is local `openmind-om0`. It is responsible for language understanding, reasoning, planning and response synthesis. Knowledge stores, memory, calculators, validators and capability handlers are tools or data services. They do not own model sessions or final responses.

The bot registry, expert registry, skills, prompts and historical agent profiles may describe roles or procedures. They do not authorize independent assistants, model clients, sessions or delegation. `UnifiedBotRuntime` is disabled and direct construction is rejected. The legacy `createOpenMindMasterNetwork()` factory and `OpenMindMasterCouncil` class reject use with `SINGLE_INTELLIGENCE_ONLY`.

## Frozen modality scope

Audio, image and video are **FROZEN / NOT IN SCOPE**. Do not install, register or invoke Whisper, Piper, VLM, image-generation, OCR-from-image or video-analysis handlers. Do not add modality-specific APIs, workers, models or fallback providers. Existing code and catalogs in those areas are reference material only. Media requests must fail with an explicit unsupported/frozen result.

Future reconsideration requires one native model/checkpoint that supports the modality within the same intelligence core. It must not reintroduce separate specialist AIs.

## Model and deployment readiness

- The repository contains the OM-0 model implementation and training pipeline, but no trained general-purpose checkpoint.
- The default OM-0 implementation initializes randomly and is not evidence of useful assistant quality.
- A local checkpoint, Python/PyTorch environment, storage, authentication, audit and HostAgent configuration must be verified on the target machine.
- Unit tests and CI prove only the code paths exercised; they do not prove model capability or production readiness.
- No remote inference API, cloud model or automatic model fallback is allowed in the canonical runtime.

## Compatibility

Legacy names or reference catalogs may remain to avoid breaking file paths and historical records. They are not active orchestration paths. The authoritative design is [Single Intelligence Architecture](SINGLE_INTELLIGENCE_ARCHITECTURE.md), while older HLDs and network maps are historical references only.
