# OpenMind Intelligence Network

## Purpose

The intelligence network gives every registered system a stable, namespaced identity and records explicit relationships between existing OpenMind registries. It is a registry/relationship graph, not a claim that every catalog entry is installed, trained, connected to a provider or production-ready.

## Stable identity scheme

| Entity | ID form | Source |
|---|---|---|
| Non-generative AI | `ai_system:<registry-id>` | `library/ai_systems/` |
| Generative model | `generative_model:<model-id>` | `CATALOG/index.json#models` |
| Teacher model | `teacher_model:<model-id>` | `CATALOG/index.json#teacher_models` |
| Agent | `agent:<agent-key>` | Live `AgentRegistry` |
| Bot | `bot:<bot-id>` | `agents/bots/registry.json` |
| Expert | `expert:<expert-id>` | `ExpertRegistry` |
| Capability | `capability:<capability-id>` | `library/capabilities/` |
| Runtime/component/provider/master/core/platform/proxy | `<type>:<source-id>` | Runtime registries and catalogs |

The original local IDs remain unchanged for compatibility. Namespaced IDs are stable cross-registry identities.

## Network construction

`OpenMindGenerativeRuntime` builds `intelligenceNetwork` after its catalogs, AgentRegistry, ComponentRegistry and UnifiedBotRuntime are initialized. It also registers the same object on OpenMindCore as `openmind.intelligenceNetwork`.

```js
const runtime = await createOpenMindGenerativeRuntime(options);
const network = runtime.intelligenceNetwork;

network.get("bot:study-tutor");
network.list({entityType:"agent"});
network.neighbors("bot:study-tutor", {direction:"out"});
network.summary();
network.toJSON();
```

The lower-level `createOpenMindIntelligenceNetwork({runtime})` accepts an already constructed runtime. `IntelligenceNetworkRegistry` rejects duplicate IDs and edges whose endpoints do not exist.

## Explicit relationship types

- `implemented_by`: Agent to its catalogued component.
- `delegates_to`: Bot to an Agent explicitly named by its registered-agent list.
- `uses_component` / `composed_from`: Bot to an existing component named in its composition.
- `runs_on`: Bot to the declared UnifiedBotRuntime.
- `may_use`: Bot to the generative runtime when the bot blueprint declares generative execution.
- `registered_with`: Generative model to the generative runtime.
- `routed_by`: Model to ModelProviderRouter only when a router service exists.
- `exposed_through`: Registered Expert to the domain-expertise capability.
- `coordinates`: Primary Master profile to catalogued specialist Master profiles.
- `operates_in` / `inherits_from`: Master/Core profile relationships.
- `depends_on`: Component dependencies only when both IDs resolve to catalogued runtime components.
- `candidate_teacher_for`: Teacher-model catalog entry to OM-0; this is a training relationship, not proof of installed weights.

## Availability semantics

- `LOADED` / `REGISTERED`: a runtime registry contains the handler or component.
- `PARTIALLY_AVAILABLE` / `UNAVAILABLE`: status returned by the existing bot runtime.
- `CATALOG_ONLY`: reference metadata without a verified runtime binding.
- `TRAINING_SCAFFOLD`: model code/configuration exists but pretrained weights are not claimed.
- `CONFIGURED_NOT_PROBED`: a provider router is registered, but connectivity/model health has not been probed.
- Platform and proxy catalog entries remain unavailable until their actual adapters are implemented and configured.

The graph deliberately does not infer edges from similar names, broad keywords or catalog adjacency. Missing relationships remain missing and can be added only when a real registry contract or executable adapter proves them.
