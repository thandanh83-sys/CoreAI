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


## File and submodule identity

The parent repository file map assigns `om-file:<canonical-relative-path>` to every tracked parent-repository blob. The identity is a lookup key and provenance reference; it is not a capability or proof that a file is loaded. Executable Agents receive their entrypoint file ID when `createOpenMindMasterNetwork()` registers them on the Message Bus. Static files, prompts, skills, documentation and datasets remain addressable resources, not autonomous actors.

Git submodules use `om-submodule:<canonical-submodule-path>`. The identity-network catalog records the upstream URL, pinned gitlink commit and review state for each submodule. A gitlink does not contain the upstream repository's internal tree; internal-file inventory and content review must be fetched from the pinned upstream commit and are tracked separately from the parent file map.

At runtime:

```js
const file = identityRegistry.identifySelf(import.meta.url);
const external = identityRegistry.getSubmodule("sources/example-project");
```

## Multi-Master coordination

The Master Council is a bounded hierarchy, not a single overloaded executor:

- **Primary Master**: accepts the global objective, routes work, collects proposals and performs final plan reconciliation.
- **Knowledge Master**: retrieval, evidence, source grounding and memory.
- **Workflow Master**: decomposition, dependency planning, dispatch and retry coordination.
- **Quality Master**: validation, policy checks, audit evidence and regression review.
- **Language Master**: language generation, editing, localization and response normalization.

Secondary Masters prepare domain proposals in parallel. The primary coordinator aggregates their plans, coalesces identical node contracts, flags duplicate-ID contract conflicts and reports unresolved dependencies. The merged structure is explicitly marked `executable: false` and requires primary review; aggregation never bypasses plan approval, governance, capability authorization or HostAgent.

Enabled Agent manifests are automatically registered as `agent:<agent-key>` Message Bus participants when the Master network is constructed. They expose bounded describe/message contracts; registration does not grant direct execution rights. Bot blueprints remain catalog-only unless a runtime handler is actually available.

## Cross-server messaging

`FederatedHttpTransportHub` can be injected into `createOpenMindMasterNetwork({transportHub})` and implements the transport contract consumed by `IdentityMessageBus`. Configure explicit HTTPS peers with a unique peer ID, endpoint, 32+ character shared secret and, preferably, an allowed participant-ID list.

The adapter signs each message with HMAC-SHA256, verifies signatures in constant time, enforces a timestamp window, rejects replayed nonces and bounds payload size. A trusted server ingress must authenticate the request headers and call `hub.accept({peerId,timestamp,nonce,signature,message})`. Delivery is best-effort asynchronous HTTP POST: it is not a durable queue, does not provide exactly-once delivery, and requires deployment-level ingress wiring, peer secret management, monitoring and retry policy.

Example construction:

```js
import {IdentityMessageBus,FederatedHttpTransportHub} from "../core_systems/identity_message_bus.js";

const transportHub = new FederatedHttpTransportHub({
  nodeId: "openmind-node-a",
  peers: [{
    id: "openmind-node-b",
    url: "https://node-b.example/internal/openmind/messages",
    secret: process.env.OPENMIND_FEDERATION_SECRET,
    participantIds: ["om-master:knowledge-master"]
  }]
});
const messageBus = new IdentityMessageBus({identityRegistry,transportHub});
const council = await createOpenMindMasterNetwork({messageBus});
```

Never commit federation secrets. Use a different secret per peer pair and rotate them through the host's secret manager.
