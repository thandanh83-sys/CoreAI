# OpenMind Generative Runtime — Single Intelligence

This document is superseded by [Single Intelligence Architecture](SINGLE_INTELLIGENCE_ARCHITECTURE.md).

## Canonical decision

OpenMind runs one intelligence core and one generative model: local `openmind-om0`. The canonical runtime composes one `OpenMindMaster` through `createOpenMindMaster()`, one `GenerativeConversation`, one `GenerativeAI` service and one native local provider.

The former multi-Master design is not used by the canonical runtime. Secondary Masters, independent bot execution, bot-to-bot collaboration, model ensembles, specialist model calls and generative fallbacks are outside the single-intelligence architecture.

## Capability model

Agent, bot, expert, skill, prompt, knowledge, memory and capability registries are retained only as discovery metadata, local data services or deterministic tool handlers. A capability can provide data or perform a bounded operation, but it must not create its own model client, model session or final answer. Results return to the shared OpenMind context for synthesis by the one OM-0 model.

## Runtime and security

- Authenticated ingress binds a trusted principal.
- All generative reasoning uses the one local OM-0 provider over private stdio.
- Planning is performed by the same model and validated before execution.
- HostAgent remains the authorization and side-effect boundary.
- Missing local model assets or unavailable capabilities fail closed; no external AI fallback is allowed.

## Compatibility notes

The runtime retains the legacy property name `masterCouncil` for compatibility with existing callers and tests. In the canonical composition, this property contains the single `OpenMindMaster`; it is not a council or a collection of Masters.

Legacy methods for collaborative planning route to the single planner. Independent Master messaging and bot collaboration return `SINGLE_INTELLIGENCE_ONLY` or are unsupported.

## Readiness

The single-intelligence architecture does not imply that OM-0 is already a strong general-purpose model. The current model initializes randomly, no trained general-purpose checkpoint is committed, and its default context/model size is not sufficient for the intended broad workload. Multimodal input also remains incomplete. See the readiness and acceptance criteria in [Single Intelligence Architecture](SINGLE_INTELLIGENCE_ARCHITECTURE.md).
