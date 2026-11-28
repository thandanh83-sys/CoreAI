import { NetworkPolicyAgent } from "./network_policy_agent/index.js";

export const AgentMap = Object.create(null);
export const AgentRegistry = {
  agents: Object.create(null),

  register(agent) {
    const info = agent?.agentInfo;
    if (!info || typeof info !== "object" || typeof info.key !== "string" || !info.key.trim()) {
      throw new TypeError("Agent must expose agentInfo.key");
    }
    if (!info.capabilities || typeof info.capabilities !== "object") {
      throw new TypeError("Agent must expose agentInfo.capabilities");
    }
    if (AgentMap[info.key]) throw new Error("Duplicate agent key: " + info.key);

    for (const [capability, methodName] of Object.entries(info.capabilities)) {
      if (typeof agent[methodName] !== "function") {
        throw new TypeError("Missing method " + methodName + " for capability " + capability);
      }
    }

    AgentMap[info.key] = agent;
    this.agents[info.key] = info;
    return info.key;
  },

  getAllAgentKeys() {
    return Object.keys(this.agents);
  },

  getAgent(key) {
    return AgentMap[key] || null;
  },

  detectIntent(text) {
    const input = String(text || "").toLocaleLowerCase();
    for (const [key, info] of Object.entries(this.agents)) {
      for (const [intent, keywords] of Object.entries(info.intentPatterns || {})) {
        if (keywords.some((keyword) => input.includes(String(keyword).toLocaleLowerCase()))) {
          return { agentKey: key, intent };
        }
      }
    }
    return null;
  },

  async dispatch(intent, payload = {}) {
    for (const [key, info] of Object.entries(this.agents)) {
      const methodName = info.capabilities?.[intent];
      if (methodName) return AgentMap[key][methodName](payload);
    }
    throw new Error("No registered agent supports intent: " + intent);
  }
};

AgentRegistry.register(NetworkPolicyAgent);

export async function dispatchDetectedIntent(text, payload = {}) {
  const detected = AgentRegistry.detectIntent(text);
  if (!detected) return null;
  const result = await AgentRegistry.dispatch(detected.intent, payload);
  return { ...detected, result };
}
