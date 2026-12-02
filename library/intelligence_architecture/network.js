import { NonGenerativeAIRegistry } from "../ai_systems/index.js";
import { ExpertRegistry } from "../expert_systems/index.js";
import { createCapabilityRegistry } from "../capabilities/index.js";
import { registerVietnameseLiteratureExperts } from "../expert_systems/vietnamese_literature.js";

const asArray = value => Array.isArray(value) ? value : [];
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const entityId = (type, id) => type + ":" + String(id);

export class IntelligenceNetworkRegistry {
  constructor() {
    this.nodes = new Map();
    this.edges = new Map();
  }

  registerNode(node) {
    if (!isRecord(node) || typeof node.id !== "string" || !/^[a-z][a-z0-9_-]*:[a-z0-9][a-z0-9._-]*$/.test(node.id)) {
      throw new TypeError("Network node requires a namespaced stable id");
    }
    if (typeof node.entityType !== "string" || !node.entityType.trim()) {
      throw new TypeError("Network node requires entityType");
    }
    if (this.nodes.has(node.id)) throw new Error("Duplicate network node: " + node.id);
    const record = Object.freeze({
      id:node.id,
      entityType:node.entityType,
      name:String(node.name || node.id),
      status:String(node.status || "REGISTERED"),
      available:node.available === true,
      source:node.source || null,
      description:String(node.description || ""),
      metadata:Object.freeze({...((isRecord(node.metadata) && node.metadata) || {})})
    });
    this.nodes.set(record.id,record);
    return record;
  }

  connect({from,to,relation,metadata={}} = {}) {
    if (!this.nodes.has(from)) throw new Error("Unknown source node: " + from);
    if (!this.nodes.has(to)) throw new Error("Unknown target node: " + to);
    if (typeof relation !== "string" || !/^[a-z][a-z0-9_-]*$/.test(relation)) {
      throw new TypeError("Edge relation is invalid");
    }
    const id = from + "|" + relation + "|" + to;
    if (this.edges.has(id)) return this.edges.get(id);
    const edge = Object.freeze({id,from,to,relation,metadata:Object.freeze({...metadata})});
    this.edges.set(id,edge);
    return edge;
  }

  get(id) { return this.nodes.get(id) || null; }

  list({entityType=null,status=null}={}) {
    return [...this.nodes.values()].filter(node =>
      (!entityType || node.entityType === entityType) && (!status || node.status === status)
    ).sort((a,b) => a.id.localeCompare(b.id));
  }

  listEdges({from=null,to=null,relation=null}={}) {
    return [...this.edges.values()].filter(edge =>
      (!from || edge.from === from) && (!to || edge.to === to) && (!relation || edge.relation === relation)
    ).sort((a,b) => a.id.localeCompare(b.id));
  }

  neighbors(id,{direction="both",relation=null}={}) {
    if (!this.nodes.has(id)) return [];
    return this.listEdges({relation}).filter(edge =>
      (direction === "out" && edge.from === id) ||
      (direction === "in" && edge.to === id) ||
      (direction === "both" && (edge.from === id || edge.to === id))
    ).map(edge => ({
      edge,
      node:this.nodes.get(edge.from === id ? edge.to : edge.from)
    }));
  }

  summary() {
    const byType = {};
    const byStatus = {};
    for (const node of this.nodes.values()) {
      byType[node.entityType] = (byType[node.entityType] || 0) + 1;
      byStatus[node.status] = (byStatus[node.status] || 0) + 1;
    }
    return {nodeCount:this.nodes.size,edgeCount:this.edges.size,byType,byStatus};
  }

  toJSON() {
    return {schemaVersion:1,nodes:this.list(),edges:this.listEdges(),summary:this.summary()};
  }
}

export function createOpenMindIntelligenceNetwork({runtime,aiRegistry=null,expertRegistry=null,capabilityRegistry=null}={}) {
  if (!isRecord(runtime) || !isRecord(runtime.catalogs)) {
    throw new TypeError("runtime with loaded catalogs is required");
  }
  const graph = new IntelligenceNetworkRegistry();
  const warnings = [];
  const catalogs = runtime.catalogs;
  const index = catalogs.index || {};
  const registry = runtime.registry || null;
  const componentRegistry = runtime.componentRegistry || null;
  const core = runtime.core || null;

  const add = (type,id,details={}) => graph.registerNode({
    id:entityId(type,id),entityType:type,...details
  });
  const has = (id) => graph.get(id) !== null;
  const edge = (from,to,relation,metadata) => {
    if (has(from) && has(to)) graph.connect({from,to,relation,metadata});
  };

  const ai = aiRegistry || new NonGenerativeAIRegistry();
  if (ai) {
    for (const item of ai.list()) add("ai_system",item.id,{
      name:item.id,status:item.status || "IMPLEMENTATION_REFERENCE",
      available:item.status === "runtime_registered",source:item.path,
      description:item.type,metadata:{algorithmType:item.type,generative:false,entityId:item.entityId || entityId("ai_system",item.id)}
    });
  } else {
    warnings.push("Non-generative AI registry was not supplied.");
  }

  add("runtime","openmind-generative-runtime",{
    name:"OpenMind Generative Runtime",status:"INSTANTIATED",available:true,
    source:"library/agent_systems/generative_runtime/"
  });
  const multimodal = runtime.multimodalRuntime || null;
  add("runtime","openmind-multimodal-capability-runtime",{
    name:"OpenMind Multimodal Capability Runtime",
    status:multimodal ? "INSTANTIATED" : "NOT_CONFIGURED",
    available:Boolean(multimodal),source:"library/multimodal_runtime/"
  });
  edge("runtime:openmind-generative-runtime","runtime:openmind-multimodal-capability-runtime","uses");
  for (const provider of multimodal?.listProviders?.() || []) {
    add("modality_provider",provider.id,{
      name:provider.id,status:provider.enabled ? "REGISTERED" : "DISABLED",
      available:provider.enabled,source:provider.source,
      description:provider.modality,
      metadata:{modality:provider.modality,operations:provider.operations,requiresApproval:provider.requiresApproval}
    });
    edge("runtime:openmind-multimodal-capability-runtime","modality_provider:"+provider.id,"registers");
  }

  add("runtime","openmind-unified-bot-runtime",{
    name:"Unified Bot Runtime",status:runtime.botRuntime ? "INSTANTIATED" : "NOT_CONFIGURED",
    available:Boolean(runtime.botRuntime),source:"library/agent_systems/unified_bot_runtime/"
  });
  add("runtime","openmind-agent-registry",{
    name:"Agent Registry",status:registry ? "CONNECTED" : "NOT_CONFIGURED",
    available:Boolean(registry),source:"library/agent_systems/registry.js"
  });
  add("runtime","openmind-component-registry",{
    name:"Component Registry",status:componentRegistry ? "CONNECTED" : "NOT_CONFIGURED",
    available:Boolean(componentRegistry),source:"library/core_systems/component_registry.js"
  });
  edge("runtime:openmind-generative-runtime","runtime:openmind-unified-bot-runtime","owns");
  edge("runtime:openmind-generative-runtime","runtime:openmind-agent-registry","uses");
  edge("runtime:openmind-generative-runtime","runtime:openmind-component-registry","uses");

  const router = core?.getService?.("modelProviderRouter") || null;
  if (router) {
    add("model_provider","model-provider-router",{
      name:"Model Provider Router",
      status:typeof router.invoke === "function" ? "CONFIGURED_NOT_PROBED" : "INVALID_ADAPTER",
      available:typeof router.invoke === "function",
      source:"library/data_and_model_adapters/model_provider_router/"
    });
    edge("runtime:openmind-generative-runtime","model_provider:model-provider-router","uses");
  }

  const models = asArray(index.models);
  for (const model of models) {
    if (!model || typeof model.id !== "string") continue;
    const isTrainingScaffold = String(model.status || "").includes("TRAINING_SCAFFOLD");
    add("generative_model",model.id,{
      name:model.name || model.id,
      status:isTrainingScaffold ? "TRAINING_SCAFFOLD" : router ? "PROVIDER_CONFIGURED_NOT_PROBED" : "CATALOG_ONLY",
      available:false,
      source:model.entrypoint || "CATALOG/index.json#models",
      description:model.type || "Generative model reference",
      metadata:{runtime:model.runtime || null,enabled:model.enabled !== false,pretrainedWeights:model.pretrained_weights ?? null}
    });
    edge("generative_model:"+model.id,"runtime:openmind-generative-runtime","registered_with");
    if (router) edge("generative_model:"+model.id,"model_provider:model-provider-router","routed_by");
  }

  for (const model of asArray(index.teacher_models)) {
    if (!model || typeof model.id !== "string") continue;
    add("teacher_model",model.id,{
      name:model.name || model.id,status:model.enabled === false ? "DISABLED" : "CATALOG_ONLY",
      available:false,source:model.model_card_url || "CATALOG/index.json#teacher_models",
      metadata:{provider:model.provider || null,license:model.weight_license || null,distillationAllowed:model.distillation_allowed === true}
    });
    if (has("generative_model:openmind-om0")) edge("teacher_model:"+model.id,"generative_model:openmind-om0","candidate_teacher_for");
  }

  const componentDescriptors = asArray(index.runtime_components);
  const componentById = new Map();
  const agentByComponentId = new Map();
  for (const descriptor of componentDescriptors) {
    if (!descriptor || typeof descriptor.id !== "string") continue;
    const loaded = componentRegistry?.get?.(descriptor.id) || null;
    componentById.set(descriptor.id,descriptor);
    add("component",descriptor.id,{
      name:descriptor.name || descriptor.id,
      status:descriptor.enabled === false ? "DISABLED" : loaded?.instance ? "LOADED" : "ENABLED_NOT_LOADED",
      available:Boolean(loaded?.enabled && loaded?.instance),
      source:descriptor.entrypoint_path || descriptor.manifest_path || "CATALOG/index.json",
      description:descriptor.description || "",
      metadata:{componentType:descriptor.type,category:descriptor.category,version:descriptor.version || null}
    });
    if (descriptor.type === "agent" && descriptor.agent_key) agentByComponentId.set(descriptor.id,descriptor.agent_key);
  }

  const agentKeys = registry?.getAllAgentKeys?.() || Object.keys(registry?.agents || {});
  for (const key of agentKeys) {
    const info = registry?.agents?.[key] || {};
    const component = componentDescriptors.find(item => item.type === "agent" && item.agent_key === key);
    add("agent",key,{
      name:info.name || component?.name || key,
      status:"REGISTERED",available:Boolean(registry?.getAgent?.(key)),
      source:component?.entrypoint_path || component?.component_path || "library/agent_systems/registry.js",
      description:info.description || component?.description || "",
      metadata:{entityId:entityId("agent",key),componentId:component?.id || null,capabilities:Object.keys(info.capabilities || {})}
    });
    if (component?.id) edge("agent:"+key,"component:"+component.id,"implemented_by");
  }

  const liveBotStatuses = new Map(asArray(runtime.listBots?.()).map(bot => [bot.id,bot]));
  const botBlueprints = asArray(catalogs.botRegistry?.bots);
  for (const bot of botBlueprints) {
    if (!bot || typeof bot.id !== "string") continue;
    const live = liveBotStatuses.get(bot.id) || runtime.botRuntime?.getBotStatus?.(bot.id) || null;
    const status = live?.status || (runtime.botRuntime ? "REGISTERED_NOT_PROBED" : "BLUEPRINT_ONLY");
    add("bot",bot.id,{
      name:bot.name || bot.id,status,available:live?.canExecuteTask === true || live?.status === "READY",
      source:"agents/bots/registry.json",
      description:bot.mission || bot.domain || "",
      metadata:{entityId:entityId("bot",bot.id),handlerId:bot.native_composition?.handler_id || bot.id,
        runtimeId:bot.native_composition?.runtime_id || null,executionModes:asArray(bot.native_composition?.execution_modes)}
    });
    const runtimeId = bot.native_composition?.runtime_id;
    if (runtimeId === "openmind-unified-bot-runtime") edge("bot:"+bot.id,"runtime:openmind-unified-bot-runtime","runs_on");
    for (const componentId of asArray(bot.native_composition?.component_ids)) {
      edge("bot:"+bot.id,"component:"+componentId,"composed_from");
    }
    for (const registeredId of asArray(bot.native_composition?.registered_agent_ids)) {
      const agentKey = agentByComponentId.get(registeredId) || (agentKeys.includes(registeredId) ? registeredId : null);
      if (agentKey) edge("bot:"+bot.id,"agent:"+agentKey,"delegates_to");
      if (componentById.has(registeredId)) edge("bot:"+bot.id,"component:"+registeredId,"uses_component");
    }
    if (asArray(bot.native_composition?.execution_modes).includes("generative")) {
      edge("bot:"+bot.id,"runtime:openmind-generative-runtime","may_use");
    }
  }

  const experts = expertRegistry || new ExpertRegistry();
  if (runtime.knowledge && experts.list().length === 0) {
    try {
      registerVietnameseLiteratureExperts({registry:experts,knowledge:runtime.knowledge,conversation:runtime.conversation || null});
    } catch (error) {
      warnings.push("Vietnamese literature experts were not registered: " + (error?.message || String(error)));
    }
  }
  for (const expert of experts.list()) {
    add("expert",expert.id,{
      name:expert.domain,status:"REGISTERED",available:true,
      source:"library/expert_systems/",
      description:expert.description,
      metadata:{entityId:entityId("expert",expert.id),domain:expert.domain,keywords:expert.keywords}
    });
  }

  const capabilities = capabilityRegistry || createCapabilityRegistry({expertRegistry:experts});
  for (const capability of capabilities.list()) {
    add("capability",capability.id,{
      name:capability.id,status:"REGISTERED",available:capabilities.has(capability.id),
      source:"library/capabilities/",
      description:"Independent reusable OpenMind capability",
      metadata:{entityId:entityId("capability",capability.id)}
    });
  }

  const masters = asArray(index.master_profiles);
  for (const profile of masters) {
    if (!profile?.id) continue;
    add("master",profile.id,{
      name:profile.id,status:"ROUTING_PROFILE",available:true,
      source:"CATALOG/index.json#master_profiles",
      metadata:{role:profile.role,priority:profile.priority ?? null,coreId:profile.core_id || null}
    });
  }
  const primary = masters.find(item => item.role === "primary");
  if (primary) for (const specialist of masters.filter(item => item.role === "specialist")) {
    edge("master:"+primary.id,"master:"+specialist.id,"coordinates");
  }

  for (const expert of experts.list()) edge("expert:"+expert.id,"capability:domain-expertise","exposed_through");
  for (const profile of asArray(index.core_profiles)) {
    if (!profile?.id) continue;
    add("core",profile.id,{
      name:profile.id,status:profile.role === "root" ? "ROOT_PROFILE" : "CHILD_PROFILE",
      available:true,source:"CATALOG/index.json#core_profiles",
      metadata:{role:profile.role,serviceScope:profile.service_scope || null}
    });
  }

  for (const platform of asArray(catalogs.platforms?.modules)) {
    if (!platform?.id) continue;
    add("platform",platform.id,{
      name:platform.name || platform.id,status:"CATALOG_ONLY",available:false,
      source:"CATALOG/platform-registry.json",
      description:platform.purpose || platform.description || "",
      metadata:{group:platform.group || null,integrationStatus:platform.integration_status || null}
    });
  }
  for (const proxy of asArray(catalogs.proxyTypes?.modules)) {
    if (!proxy?.id) continue;
    add("proxy",proxy.id,{
      name:proxy.name || proxy.id,status:proxy.integration_status || "CATALOG_ONLY",
      available:false,source:"CATALOG/proxy-types.json",
      description:proxy.purpose || "",
      metadata:{riskLevel:proxy.risk_level || null}
    });
  }

  for (const profile of masters) if (profile.core_id) edge("master:"+profile.id,"core:"+profile.core_id,"operates_in");
  for (const profile of asArray(index.core_profiles)) if (profile.parent) edge("core:"+profile.id,"core:"+profile.parent,"inherits_from");

  for (const descriptor of componentDescriptors) {
    for (const dependency of asArray(descriptor.dependencies)) {
      if (componentById.has(dependency)) edge("component:"+descriptor.id,"component:"+dependency,"depends_on");
    }
  }

  return Object.freeze({
    graph,
    aiRegistry:ai,
    agentRegistry:registry,
    botRuntime:runtime.botRuntime || null,
    expertRegistry:experts,
    capabilityRegistry:capabilities,
    warnings:Object.freeze(warnings),
    list:(options) => graph.list(options),
    listEdges:(options) => graph.listEdges(options),
    get:(id) => graph.get(id),
    neighbors:(id,options) => graph.neighbors(id,options),
    summary:() => graph.summary(),
    toJSON:() => graph.toJSON()
  });
}
