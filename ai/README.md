# OpenMind AI Resource Map

This directory is the **single navigation point** for the AI ecosystem. It links to authoritative registries and implementation folders; it does not collect all definitions, prompts or source code into one file.

- [`registry.json`](registry.json) — machine-readable map of Agents, Bots, Skills, Prompts, shared Experts, AI systems, knowledge and runtime layers.
- [`../REPOSITORY_STRUCTURE.md`](../REPOSITORY_STRUCTURE.md) — canonical directory ownership and migration rules.

## Resource layout

```text
OpenMind/
├── ai/
│   ├── README.md
│   └── registry.json                 # Navigation index only
├── agents/
│   ├── registry.json                 # Agent discovery pointers
│   └── bots/
│       ├── registry.json             # Nine task-bot profiles
│       └── skill-prompt-registry.json
├── skills/
│   ├── agent-competencies/           # Non-bot Agent Skills
│   └── task-bots/<bot-id>/<skill-id>.md
├── prompts/
│   ├── agent-competencies/           # Non-bot Agent Prompts
│   └── task-bots/<bot-id>/<prompt-id>.md
├── experts/
│   └── registry.json                 # Shared domain-expert index
└── library/
    ├── agent_systems/                # Agent implementations and orchestration
    ├── capabilities/                 # Reusable cross-Agent capabilities
    ├── expert_systems/               # Shared ExpertRegistry and adapters
    ├── specialized_ai/               # Narrow, domain-specific AI modules
    ├── ai_systems/                   # Non-generative AI registry
    ├── knowledge_systems/            # Knowledge and specialist networks
    └── data_and_model_adapters/      # Model/provider and multimodal adapters
```

## Separation of responsibilities

| Resource | What it represents | Where its implementation lives |
|---|---|---|
| Agent | Task-scoped component with identity, capabilities and bounded contract | `library/agent_systems/<agent>/` or component path in `CATALOG/agents.json` |
| Bot | Task-oriented composition with its own lifecycle and capability gates | `agents/bots/registry.json`; runtime in `library/agent_systems/unified_bot_runtime/` |
| Skill | Reusable procedure and competency contract | One Markdown file under `skills/` |
| Prompt | Versioned invocation instruction linked to one Skill | One Markdown file under `prompts/` |
| Shared Expert | Domain-scoped handler callable by multiple Agents | Registry in `experts/`; implementation under `library/expert_systems/` and domain modules |
| Shared Capability | Small reusable operation, not an autonomous Agent | One module under `library/capabilities/` |
| Specialized AI | Narrow deterministic or model-backed domain implementation | One component under `library/specialized_ai/` or another declared domain |
| Generative AI | Model/provider-backed generation | Generative Runtime, provider adapters and configured models |
| Knowledge Specialist | Domain knowledge retrieval/analysis service | `library/knowledge_systems/` |

## Important design rules

1. **One index, many files.** The central index is a map, not a container for every Agent/Skill/Prompt implementation.
2. **Single source of truth.** `CATALOG/agents.json`, `agents/bots/registry.json`, the two Skill/Prompt registries and the Expert registry are authoritative for their own domains. `ai/registry.json` only links them.
3. **Shared means registered once.** Agents refer to shared Experts and Capabilities by ID; they do not own duplicated copies.
4. **Keep runtime paths stable during migration.** Existing imports and component manifests still point into `library/`. New organization files do not silently move those modules.
5. **No false readiness.** A manifest, Skill, Prompt or profile does not prove a model is trained, an adapter is configured or a service is deployed.
6. **Incremental changes.** New resource groups should get their own README, registry and independent files; validate imports and tests before moving old code.

## Current implementation boundary

The repository has six Agent manifests, nine task-bot profiles registered with `UnifiedBotRuntime`, independent Skill and Prompt files for non-bot Agents and task bots, a shared ExpertRegistry framework, reusable capability modules and specialist AI modules. Bot handler readiness is separate from provider, tool and modality readiness. Voice and multimodal operations require configured adapters; robotics remains within its declared offline research/simulation boundary.

The AI resource map is a discovery layer only. It does not automatically inject every Skill/Prompt into model requests or grant external execution permissions.
