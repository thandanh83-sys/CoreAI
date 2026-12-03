# OpenMind Task-Bot Runtime

**Status:** Nine bot handlers are registered in the unified runtime.

## Bot lineup

| Bot | Runtime behavior | Current boundary |
|---|---|---|
| Research Analyst | Local knowledge retrieval, evidence-oriented synthesis | General web search needs an approved connector |
| Study Tutor | Learning intake, local knowledge context, generative tutoring | Advanced solving requires a configured model |
| Software Engineer | Read-only code inspection and review markers | Writes, shell and test execution require sandbox tools and approval |
| Document Analyst | Text ingestion and analysis | PDF/DOCX/OCR parsing requires format adapters |
| Content Studio | Outline generation and generative drafting | Model required for full prose generation |
| Voice Assistant | FROZEN — blueprint/reference only | Audio capture, ASR and TTS are outside current text-only scope |
| Multimodal Observer | FROZEN — blueprint/reference only | Image/video/audio perception is outside current text-only scope |
| Project Coordinator | Task decomposition and bounded bot delegation | Parallelism and delegation are capped |
| Robotics Researcher | Offline architecture and simulation planning | No physical device control |

## Shared architecture

```text
Client / API
  -> OpenMindGenerativeRuntime
  -> Master Council / UnifiedBotRuntime
  -> Bot handler + shared task context
  -> AgentRegistry / Knowledge / ModelProviderRouter
  -> Policy + audit + output normalization
```

## Runtime guarantees

- A bot is only registered when a first-party handler exists.
- Each run has a task ID, lifecycle status, bounded timeout and optional AbortSignal.
- Bot-to-bot messages and lifecycle events are recorded in the runtime.
- Delegation is bounded by max parallel bots and max handoffs.
- Model/provider and modality availability are reported separately from handler readiness.
- External writes, shell, account actions and physical device control are not granted by default.

See Unified Intelligence Runtime and the tests under library/agent_systems/unified_bot_runtime/tests/.
