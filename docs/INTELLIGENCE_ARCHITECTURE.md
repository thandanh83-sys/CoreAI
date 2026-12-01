# OpenMind Intelligence Architecture

## Separate entity types

| Type | Responsibility | Existing implementation boundary |
|---|---|---|
| Non-generative AI | Classification, prediction, clustering, recommendation and other bounded AI methods | `library/machine_learning/`; indexed by `library/ai_systems/` |
| Agent | Pursue a goal through bounded planning, delegation and tool use | `library/agent_systems/` |
| Bot | Automate a defined interaction or workflow with lifecycle and policy gates | `agents/bots/registry.json` and `library/agent_systems/unified_bot_runtime/` |
| Expert | Provide an executable handler for a named knowledge domain | `library/expert_systems/` |
| Capability | Perform one reusable function with a narrow contract | `library/capabilities/` |

Generative models are intentionally excluded from the non-generative AI registry. They remain in the existing generative runtime and model-provider router.

In `NON_GENERATIVE_AI_TYPES`, `expert_system` means an AI technique based on explicit domain rules and inference. An `expert` entity means a registered domain specialist handler. These are different concepts and must not be merged.

## Eight independent capabilities

1. Domain expertise: delegates only to a registered domain expert.
2. Synthesis: combines supplied evidence and reports conflicting values.
3. Coordination: validates task dependencies and creates a bounded plan; it does not execute tasks.
4. Information management: stores and retrieves tenant-scoped records with versions.
5. Psychological understanding: detects explicit communication wording cues and offers response guidance; it is not a diagnosis.
6. Question answering: extracts relevant supplied evidence and returns unknown when evidence is insufficient.
7. Reading comprehension: extracts document structure, sentences and terms; it does not claim semantic verification.
8. Presentation: formats supplied content without changing its factual meaning.

## Separation rules

- An Agent may call capabilities; it is not itself a capability.
- A Bot may use an Agent, but its workflow identity and lifecycle remain separate.
- An Expert is registered only when an executable domain handler exists.
- AI methods are tools or algorithms, not automatically agents or bots.
- Synthesis does not replace domain expertise; coordination does not execute; presentation does not create facts.
- Missing providers, adapters, evidence or expert handlers must produce an explicit unavailable/unknown result.
- These modules are deterministic foundations. They do not imply production deployment or general-purpose understanding.

## Current integration boundary

The registries remain separate and preserve their existing runtime contracts. `OpenMindGenerativeRuntime` now constructs `intelligenceNetwork` after its catalogs, AgentRegistry, ComponentRegistry and UnifiedBotRuntime are initialized, then exposes it through OpenMindCore as `openmind.intelligenceNetwork`. The graph assigns namespaced IDs and records only relationships explicitly declared by registries or manifests. This is a discovery and relationship layer: it does not rewrite all nine bot handlers to invoke every capability, and it does not imply that catalog-only models, platforms or proxies are installed or available. See [INTELLIGENCE_NETWORK.md](INTELLIGENCE_NETWORK.md) for IDs, edge semantics and status meanings.
