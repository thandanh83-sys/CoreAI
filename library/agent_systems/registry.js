import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { componentRegistry, openMindCore } from "../core_systems/component_registry.js";

const libraryRoot = resolve(fileURLToPath(new URL("..",import.meta.url)));
const repositoryRoot = resolve(libraryRoot,"..");
const catalogIndexPath = resolve(repositoryRoot,"CATALOG/index.json");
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

  async load({rootDirectory=null,catalogIndexPath:catalogPath=catalogIndexPath,repositoryRoot:root=repositoryRoot}={}) {
    componentRegistry.clear();
    for (const key of Object.keys(AgentMap)) delete AgentMap[key];
    for (const key of Object.keys(this.agents)) delete this.agents[key];

    const report = rootDirectory
      ? await componentRegistry.loadFromDirectory(rootDirectory)
      : await componentRegistry.loadFromCatalog({catalogIndexPath:catalogPath,repositoryRoot:root});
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

  listCapabilities() {
    const components = componentRegistry.list({type:"agent",enabledOnly:true});
    const componentByAgentKey = new Map(components.map(component => [
      component.manifest.agent_key,
      component.id
    ]));
    return Object.entries(this.agents).flatMap(([agentKey,info]) =>
      Object.entries(info.capabilities || {}).map(([capability,methodName]) => ({
        capability,
        agentKey,
        agentName:info.name || agentKey,
        methodName,
        componentId:componentByAgentKey.get(agentKey) || null,
        description:info.description || ""
      }))
    ).sort((a,b) => a.capability.localeCompare(b.capability) || a.agentKey.localeCompare(b.agentKey));
  },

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

  async dispatch(intent,payload={}, {agentKey,coreContext}={}) {
    const candidates = agentKey ? [[agentKey,this.agents[agentKey]]] : Object.entries(this.agents);
    for (const [key,info] of candidates) {
      if (!info) continue;
      const methodName = info.capabilities?.[intent];
      if (methodName) {
        const values = payload && typeof payload === "object" && !Array.isArray(payload)
          ? {...payload}
          : {input:payload};
        const sharedContext = coreContext || values.coreContext ||
          openMindCore.createRunContext({principal:values.principal ?? null});
        return AgentMap[key][methodName]({
          ...values,
          core:openMindCore,
          coreContext:sharedContext
        });
      }
    }
    throw new Error("No registered agent supports intent: " + intent);
  }
};

export const componentLoadReport = await AgentRegistry.load();

/**
 * Creates the system-level master with the live index-backed AgentRegistry.
 * New agents are discovered through CATALOG/index.json; no list is maintained here.
 */
export async function createOpenMindMaster(options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("options must be an object");
  }
  const {
    registry = AgentRegistry,
    core = openMindCore,
    planCreator:providedPlanCreator = null,
    modelProviderRouter:providedRouter = null,
    providers = null,
    generate = null,
    model = null,
    planOperation = "generate-plan",
    planRequiredCapabilities = ["text-generation"],
    maxPlanSteps = 16,
    ...masterOptions
  } = options;
  if (!core || typeof core.createRunContext !== "function" ||
      typeof core.getService !== "function" || typeof core.registerService !== "function") {
    throw new TypeError("core must implement run contexts and shared services");
  }

  const [{OpenMindMaster},{GenerativePlanCreator},{ModelProviderRouter,GenerativeAI}] = await Promise.all([
    import("./agent_pipeline_orchestrator/index.js"),
    import("./task_playbook_planner/index.js"),
    import("../data_and_model_adapters/model_provider_router/index.js")
  ]);

  let router = providedRouter || core.getService("modelProviderRouter");
  if (providers !== null) {
    if (!Array.isArray(providers)) throw new TypeError("providers must be an array");
    router = new ModelProviderRouter({providers});
  }
  if (router) {
    if (typeof router.invoke !== "function") throw new TypeError("modelProviderRouter must implement invoke()");
    core.registerService("modelProviderRouter",router,{
      replace:core.getService("modelProviderRouter") !== null
    });
    const generativeAI = new GenerativeAI({router,model});
    core.registerService("generativeAI",generativeAI,{
      replace:core.getService("generativeAI") !== null
    });
  }

  const planCreator = providedPlanCreator || new GenerativePlanCreator({
    generate,
    modelProviderRouter:router,
    operation:planOperation,
    requiredCapabilities:planRequiredCapabilities,
    maxSteps:maxPlanSteps,
    model
  });
  return new OpenMindMaster({...masterOptions,registry,core,planCreator});
}

export async function dispatchDetectedIntent(text,payload={}) {
  const detected = AgentRegistry.detectIntent(text);
  if (!detected) return null;
  const result = await AgentRegistry.dispatch(detected.intent,payload,{agentKey:detected.agentKey});
  return {...detected,result};
}
