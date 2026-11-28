import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { componentRegistry } from "../core_systems/component_registry.js";

const libraryRoot = resolve(fileURLToPath(new URL("..",import.meta.url)));
export const ComponentRegistry = componentRegistry;
export const AgentMap = Object.create(null);

export const AgentRegistry = {
  agents:Object.create(null),
  loadReport:null,

  register(agent,{componentId=null}={}) {
    const info = agent?.agentInfo;
    if (!info || typeof info !== "object" || typeof info.key !== "string" || !info.key.trim()) throw new TypeError("Agent must expose agentInfo.key");
    if (!info.capabilities || typeof info.capabilities !== "object") throw new TypeError("Agent must expose agentInfo.capabilities");
    if (AgentMap[info.key]) throw new Error("Duplicate agent key: " + info.key);
    for (const [capability,methodName] of Object.entries(info.capabilities)) {
      if (typeof methodName !== "string" || typeof agent[methodName] !== "function") throw new TypeError("Missing method " + methodName + " for capability " + capability);
    }
    if (componentId) {
      const component = componentRegistry.get(componentId);
      if (!component || component.type !== "agent" || component.manifest.agent_key !== info.key) throw new Error("Agent key does not match component manifest: " + componentId);
    }
    AgentMap[info.key] = agent;
    this.agents[info.key] = info;
    return info.key;
  },

  async load({rootDirectory=libraryRoot}={}) {
    const report = await componentRegistry.loadFromDirectory(rootDirectory);
    report.agentErrors = [];
    for (const component of componentRegistry.list({type:"agent",enabledOnly:true})) {
      if (AgentMap[component.manifest.agent_key]) continue;
      if (!component.instance || typeof component.instance !== "object") {
        report.agentErrors.push({id:component.id,error:"Agent entrypoint did not export an object"});
        continue;
      }
      try {
        this.register(component.instance,{componentId:component.id});
      } catch (error) {
        report.agentErrors.push({id:component.id,error:error instanceof Error ? error.message : String(error)});
      }
    }
    this.loadReport = report;
    return report;
  },

  async refresh(options={}) { return this.load(options); },
  getAllAgentKeys() { return Object.keys(this.agents); },
  getAgent(key) { return AgentMap[key] || null; },

  detectIntent(text) {
    const input = String(text || "").toLocaleLowerCase();
    let bestMatch = null;
    let bestLength = 0;
    for (const [key,info] of Object.entries(this.agents)) {
      for (const [intent,keywords] of Object.entries(info.intentPatterns || {})) {
        for (const keyword of keywords || []) {
          const normalized = String(keyword).toLocaleLowerCase();
          if (normalized && normalized.length > bestLength && input.includes(normalized)) {
            bestMatch = {agentKey:key,intent,matchedKeyword:keyword};
            bestLength = normalized.length;
          }
        }
      }
    }
    return bestMatch;
  },

  async dispatch(intent,payload={}, {agentKey}={}) {
    const candidates = agentKey ? [[agentKey,this.agents[agentKey]]] : Object.entries(this.agents);
    for (const [key,info] of candidates) {
      if (!info) continue;
      const methodName = info.capabilities?.[intent];
      if (methodName) return AgentMap[key][methodName](payload);
    }
    throw new Error("No registered agent supports intent: " + intent);
  }
};

export const componentLoadReport = await AgentRegistry.load();

export async function dispatchDetectedIntent(text,payload={}) {
  const detected = AgentRegistry.detectIntent(text);
  if (!detected) return null;
  const result = await AgentRegistry.dispatch(detected.intent,payload,{agentKey:detected.agentKey});
  return {...detected,result};
}
