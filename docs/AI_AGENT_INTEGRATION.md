# AI and Agent Integration

OpenMind's registry discovers local agents from `component.json` manifests. Source snapshots are never imported automatically.

## Registered agents

| Agent | Key | Capabilities | Boundary |
|---|---|---|---|
| Network Policy Agent | `network-policy` | Inspect network profile; explain network rule | Read-only static analysis |
| Needs-Driven Utility Agent | `needs-driven-utility` | Rank needs; decide action; advance state; apply interaction; cap offline time | Deterministic local scoring over caller-supplied state/config |

## Needs-Driven Utility Agent

- Agent: `library/agent_systems/needs_driven_utility_agent/index.js`
- Decision primitives: `library/reasoning_and_decision/utility_engine/index.js`
- Runtime coordinator: `library/core_systems/local_agent_runtime/index.js`
- Persistence: `library/memory_systems/versioned_state_store/index.js`
- Lifecycle: `library/core_systems/lifecycle_state_machine/index.js`

The utility agent ranks explicitly configured goals using weighted threshold distance. It does not invent goals, call an AI API or perform arbitrary actions. The runtime host calls `tick(elapsedSeconds)` and `interact(action)`; configured effects update only the supplied state object. State can be persisted with version checks and backup recovery.

Example:

```js
import { NeedsDrivenUtilityAgent } from "../library/agent_systems/needs_driven_utility_agent/index.js";

const decision = NeedsDrivenUtilityAgent.decideNextAction({
  state: { focus: 20, energy: 70 },
  config: {
    idleAction: "idle",
    goals: [
      { id: "focus", action: "take-break", metric: "focus", threshold: 48, weight: 1.2 },
      { id: "energy", action: "rest", metric: "energy", threshold: 45, weight: 1.0 }
    ]
  }
});
```

## Network Policy Agent

- Network profile: `configs/proxy/vietnam-protection-suite.conf`
- Agent: `library/agent_systems/network_policy_agent/index.js`
- Registry: `library/agent_systems/registry.js`
- Agent metadata: `library/agent_systems/network_policy_agent/agent.json`

Request flow:
1. The host calls `AgentRegistry.detectIntent()`.
2. `AgentRegistry.dispatch()` invokes the selected capability.
3. The agent returns structured static findings.
4. A future OpenMind-native reasoning layer may explain those findings; it must not invent evidence or apply configuration changes.

Example:

```js
import { AgentRegistry } from "../library/agent_systems/registry.js";

const detected = AgentRegistry.detectIntent("Kiểm tra cấu hình proxy");
if (!detected) throw new Error("No matching OpenMind agent intent");
const report = await AgentRegistry.dispatch(detected.intent, { content: profileText });
```

## Integration boundary

Provider-dependent source code in `sources/` remains reference-only. OpenMind does not import Groq, OpenAI, DeepSeek, Gemini or another model provider into its native inference path. The agent registry and local agents use OpenMind-owned deterministic code; generation/reasoning beyond these rules remains a separate native-engine task.

## Safety and side-effect boundary

- Network Policy Agent is read-only.
- Needs-Driven Utility Agent only returns rankings or new state snapshots from explicit configuration.
- Local Agent Runtime has no hidden timer and does not automatically execute the chosen action.
- Proposed content must be validated before any separate component persists or applies it.
