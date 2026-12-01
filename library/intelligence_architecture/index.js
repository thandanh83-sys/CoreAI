import { NonGenerativeAIRegistry } from "../ai_systems/index.js";
import { ExpertRegistry } from "../expert_systems/index.js";
import { createCapabilityRegistry } from "../capabilities/index.js";

export const INTELLIGENCE_ENTITY_TYPES = Object.freeze(["ai_system","generative_model","teacher_model","agent","bot","expert","capability","component","runtime","model_provider","master","core","platform","proxy"]);

export function classifyIntelligenceEntity(entity) {
  if (!entity || typeof entity !== "object" || Array.isArray(entity)) throw new TypeError("entity must be an object");
  if (entity.type === "ai_system") {
    if (typeof entity.id !== "string" || !entity.id.trim()) throw new TypeError("AI system requires id");
    if (entity.generative === true) throw new Error("Generative models belong to the generative runtime, not the non-generative AI layer");
    return "ai_system";
  }
  if (entity.type === "agent") {
    if (!entity.agentInfo || typeof entity.agentInfo.key !== "string") throw new TypeError("Agent requires agentInfo.key");
    return "agent";
  }
  if (entity.type === "bot") {
    if (typeof entity.id !== "string" || !entity.id.trim()) throw new TypeError("Bot requires id");
    return "bot";
  }
  if (entity.type === "expert") {
    if (!entity.expertInfo || typeof entity.expertInfo.id !== "string") throw new TypeError("Expert requires expertInfo.id");
    return "expert";
  }
  if (entity.type === "capability") {
    if (!entity.capabilityInfo || typeof entity.capabilityInfo.id !== "string") throw new TypeError("Capability requires capabilityInfo.id");
    return "capability";
  }
  if (["generative_model","teacher_model","component","runtime","model_provider","master","core","platform","proxy"].includes(entity.type)) {
    if (typeof entity.id !== "string" || !entity.id.trim()) throw new TypeError(entity.type + " requires id");
    return entity.type;
  }
  throw new TypeError("Unsupported intelligence entity type");
}

export function createIntelligenceArchitecture(options = {}) {
  const experts = options.expertRegistry || new ExpertRegistry();
  return Object.freeze({
    aiSystems:new NonGenerativeAIRegistry(),
    experts,
    capabilities:createCapabilityRegistry({...options, expertRegistry:experts}),
    classify:classifyIntelligenceEntity,
    entityTypes:INTELLIGENCE_ENTITY_TYPES
  });
}

export function attachIntelligenceArchitecture(core, options = {}) {
  if (!core || typeof core.registerService !== "function" || typeof core.getService !== "function") {
    throw new TypeError("core must implement registerService() and getService()");
  }
  const serviceName = "openmind.intelligenceArchitecture";
  if (core.getService(serviceName)) throw new Error("Intelligence architecture is already attached to this core");
  const architecture = createIntelligenceArchitecture(options);
  core.registerService(serviceName, architecture);
  return architecture;
}
\nexport { IntelligenceNetworkRegistry, createOpenMindIntelligenceNetwork } from "./network.js";\n