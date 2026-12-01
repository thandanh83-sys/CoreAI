# OpenMind Task Bots

Nine first-party task bots are registered in bots/registry.json and executed by library/agent_systems/unified_bot_runtime/index.js.

- Each bot has an independent identity, handler, bounded lifecycle, task history and status.
- Bots can exchange task messages and collaborate through the shared dispatcher.
- Project Coordinator can delegate bounded work to Research Analyst, Document Analyst and Software Engineer.
- Model generation uses the configured GenerativeConversation/ModelProviderRouter.
- Local fallbacks support intake, retrieval and bounded text workflows when no provider is available.

READY means the handler is registered and can accept a task. It does not mean all external tools, audio/video/image adapters, or model endpoints are deployed. Voice and multimodal processing require explicit modality adapters; repository writes and shell execution require sandbox tools and approval; robotics remains simulation/research-only.

See ../docs/UNIFIED_INTELLIGENCE_RUNTIME.md for the current architecture and execution contracts.


## Central discovery index

- [Agent discovery index](registry.json) points to the authoritative Agent manifest in `CATALOG/agents.json`.
- [AI resource map](../ai/README.md) connects Agents, Bots, Skills, Prompts and shared Experts without duplicating their definitions.
- Agent implementations remain in `library/agent_systems/` until a reviewed compatibility migration updates manifests, imports and tests.
