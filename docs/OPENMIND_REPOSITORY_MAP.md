# OpenMind — Repository Map

**Current baseline:** single-intelligence architecture, one OM-0 text model, no independent task bots, audio/image/video frozen.

This map is a navigation aid. It distinguishes current runtime paths from catalog references, experiments and historical designs.

## 1. Canonical system

```text
Client / CLI / Web workspace
          |
Trusted host ingress + validation
          |
OpenMindGenerativeRuntime
          |
One OpenMindMaster
          |
One local OM-0 model + shared context
          |
Knowledge / memory / deterministic capabilities
          |
Policy + authorization + approval
          |
HostAgent / trusted handler
          |
One normalized response
```

The canonical inference path is local and does not use OpenAI, Gemini, Claude, Ollama, hosted Hugging Face inference or an alternate model fallback. The runtime is one AI core; tools and registries provide data or bounded deterministic operations.

## 2. Repository areas

| Path | Purpose | Runtime interpretation |
|---|---|---|
| `library/agent_systems/generative_runtime/` | Application request entrypoint | Canonical single-core entrypoint |
| `library/agent_systems/registry.js` | Agent/capability registry and master factory | `createOpenMindMaster()` creates the one canonical Master |
| `library/agent_systems/agent_pipeline_orchestrator/` | Master and declarative execution planning | One `OpenMindMaster`; legacy Council throws `SINGLE_INTELLIGENCE_ONLY` |
| `library/foundation_models/` | OM-0 source, training and worker | Text model source; no trained general-purpose checkpoint committed |
| `library/data_and_model_adapters/model_provider_router/` | Local native provider and router | Only `openmind-native-om0` over native stdio |
| `library/capabilities/` | Deterministic capability handlers | Tools called by the same core, never separate AIs |
| `library/knowledge_systems/`, `library/memory_systems/` | Knowledge and memory data services | Shared context/data, not autonomous assistants |
| `library/agent_systems/unified_bot_runtime/` | Historical task-bot implementation | Disabled; construction fails with `SINGLE_INTELLIGENCE_ONLY` |
| `agents/bots/`, `skills/task-bots/`, `prompts/task-bots/` | Task-bot profiles and guidance | Reference/evaluation material only |
| `library/data_and_model_adapters/local_speech_runtime/` | Historical speech adapters | Frozen; not registered or active |
| `library/data_and_model_adapters/multimodal_*/` | Media registries/catalogs | Frozen for audio, image and video; metadata only |
| `library/governance/`, `library/agent_systems/host_agent/` | Authorization and side-effect controls | Host policy and approval boundary |
| `library/core_systems/`, `library/memory_systems/` | State, identity and audit foundations | Host-configured persistence/services |
| `CATALOG/`, `ai/`, `agents/` | Metadata and discovery manifests | Descriptive only; not proof of implementation/readiness |
| `docs/` | Architecture, setup and acceptance | Older HLD/network diagrams are historical references unless explicitly marked canonical |
| `sources/` | Upstream sources and pinned submodules | Reference material, not active model inference |

## 3. Request lifecycle

1. Host ingress authenticates and binds a trusted principal.
2. Request validation checks envelope, actor, size and text input.
3. OpenMindGenerativeRuntime supplies shared context and calls one OpenMindMaster.
4. OpenMindMaster uses the single OM-0 model and may call deterministic capability tools.
5. Tool outputs return to the same context; no bot, secondary Master or specialist model is started.
6. A generated plan is only a proposal. Side effects require policy, authorization, approval and HostAgent.
7. Output is normalized and audit metadata is recorded under the configured host policy.

## 4. Explicitly disabled / frozen areas

- Master Council, secondary Masters, Master network construction, independent-Master execution and promotion.
- UnifiedBotRuntime, per-bot conversations, bot-to-bot collaboration and per-bot model clients.
- Audio capture, speech recognition, speech synthesis, image understanding/generation, image OCR and video analysis.
- External and hosted inference providers, model ensembles and automatic model fallback.

Legacy code and records may remain for compatibility or research. They are not active product capabilities. Any future multimodal work requires a separate architecture decision and must still use one native multimodal model/checkpoint inside the same intelligence core.

## 5. Verification boundary

The repository contains OM-0 model code and training pipeline but no trained general-purpose checkpoint. Unit tests and CI prove only code paths exercised by the tests. They do not prove useful model quality, offline operation on every host, production deployment or security of unreviewed submodules.

See [Single Intelligence Architecture](SINGLE_INTELLIGENCE_ARCHITECTURE.md), [Self-Hosted Setup](SELF_HOSTED_ASSISTANT_SETUP.md) and [Repository Structure](../REPOSITORY_STRUCTURE.md).
