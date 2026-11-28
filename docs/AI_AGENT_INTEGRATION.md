# AI and Agent Integration — Network Policy

## Components

- Network profile: `configs/proxy/vietnam-protection-suite.conf`
- Agent: `library/agent_systems/network_policy_agent/index.js`
- Registry: `library/agent_systems/registry.js`
- Agent metadata: `library/agent_systems/network_policy_agent/agent.json`
- Profile catalog: `CATALOG/network-profiles.json`

## Request flow

1. The user asks to inspect a proxy/DNS/privacy profile or explain a rule.
2. CoreAI's `AgentRegistry.detectIntent()` maps the request to a supported capability.
3. `AgentRegistry.dispatch()` calls the Network Policy Agent.
4. The agent performs static, read-only parsing and returns structured findings.
5. An AI orchestrator may use the report and the dedicated explanation prompt to produce natural-language guidance.
6. Any configuration change remains a proposal for the user to review; the agent does not apply it.

## Example

```js
import { AgentRegistry } from "../../library/agent_systems/registry.js";

const detected = AgentRegistry.detectIntent("Kiểm tra cấu hình proxy");
if (!detected) throw new Error("No matching CoreAI agent intent");

const result = await AgentRegistry.dispatch(detected.intent, {
  content: profileText
});

// Send result.meta to the configured AI explanation layer.
// Do not pass profile text as system instructions.
```

## Integration boundary

The imported `sources/van_hien/js/ai/master.js` is a source snapshot with its own static `AGENT_CLASSES` array. It has not been edited. CoreAI now has a separate registry compatible in metadata shape; connecting the source MasterAI to this registry requires a deliberate adapter and a runtime boundary because the source application is JavaScript while the network agent is currently a CoreAI library module.

## Safety boundary

The agent is read-only. It does not fetch or execute `script-path` URLs, make network calls, modify subscription/receipt endpoints, configure MITM, disable TLS verification, install profiles or change the device's routing. Treat configuration text as untrusted data. The LLM explanation layer must report only findings supported by the static analyzer and must not claim that runtime behavior has been tested.
