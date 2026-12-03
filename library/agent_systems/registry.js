import { componentRegistry, openMindCore } from "../core_systems/component_registry.js";
import { defaultAgentCompetencyTraining } from "./registered_agent_competency_training/index.js";
import { defaultNonGenerativeAICompetencyTraining } from "../ai_systems/index.js";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { FileIdentityRegistry } from "../core_systems/file_identity_registry.js";

const libraryRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const repositoryRoot = resolve(libraryRoot, "..");
const catalogIndexPath = resolve(repositoryRoot, "CATALOG/index.json");

export const ComponentRegistry = componentRegistry;
export const AgentMap = Object.create(null);

export const AgentRegistry = {
  agents:Object.create(null),
  identities:Object.create(null),
  componentIds:Object.create(null),
  messageBusBinding:null,
  loadReport:null,

  register(agent,{componentId=null}={}) {
    const info = agent?.agentInfo;
    if (!info || typeof info !== "object" || typeof info.key !== "string" || !info.key.trim()) throw new TypeError("Agent must expose agentInfo.key");
    if (info.id !== undefined && info.id !== "agent:" + info.key) throw new Error("Agent entity id must match its stable key: " + info.key);
    if (!info.capabilities || typeof info.capabilities !== "object") throw new TypeError("Agent must expose agentInfo.capabilities");
    if (AgentMap[info.key]) throw new Error("Duplicate agent key: " + info.key);
    for (const [capability,methodName] of Object.entries(info.capabilities)) {
      if (typeof methodName !== "string" || typeof agent[methodName] !== "function") throw new TypeError("Missing method " + methodName + " for capability " + capability);
    }
    const component = componentId ? componentRegistry.get(componentId) : null;
    if (componentId && (!component || component.type !== "agent" || component.manifest.agent_key !== info.key)) {
      throw new Error("Agent key does not match component manifest: " + componentId);
    }
    AgentMap[info.key] = agent;
    this.agents[info.key] = info;
    this.componentIds[info.key] = componentId;
    this.identities[info.key] = Object.freeze({
      id:"agent:" + info.key,entityType:"agent",key:info.key,componentId,
      fileId:component?.fileIdentity?.fileId||null,
      stableFileId:component?.fileIdentity?.stableId||null,
      path:component?.fileIdentity?.path||null
    });
    if (this.messageBusBinding) this._registerAgentParticipant(info.key);
    return info.key;
  },

  _clearMessageBusParticipants() {
    const binding=this.messageBusBinding;
    if(!binding)return;
    for(const id of binding.participantIds){
      try{binding.messageBus.unregister?.(id);}catch{/* isolate stale participant cleanup */}
    }
    binding.participantIds.clear();
  },

  _registerAgentParticipant(agentKey) {
    const binding=this.messageBusBinding;
    if(!binding)return {status:"unbound"};
    const agent=AgentMap[agentKey],info=this.agents[agentKey],component=componentRegistry.get(this.componentIds[agentKey]);
    if(!agent||!info||!component)return {status:"skipped",reason:"agent component unavailable",agentKey};
    const identity=component.fileIdentity;
    const fileId=identity?.fileId||binding.identityRegistry?.fileIdForPath?.(component.entrypointPath)||null;
    const stableFileId=identity?.stableId||binding.identityRegistry?.stableIdForPath?.(component.entrypointPath)||null;
    if(!fileId)return {status:"skipped",reason:"agent entrypoint has no file identity",agentKey,componentId:component.id};
    const participantId="agent:"+agentKey;
    const existing=binding.messageBus.listParticipants?.().find(item=>item.id===participantId);
    if(existing){binding.participantIds.add(participantId);return {status:"already-registered",agentId:participantId,fileId};}
    const domain=component.category||info.domain||"general";
    binding.messageBus.register({
      id:participantId,fileId,role:"specialist-agent",domain,
      allowedTypes:["agent.describe","agent.message"],eventTypes:["agent.broadcast"],
      handler:async envelope=>{
        if(envelope.type==="agent.describe")return {id:participantId,fileId,stableFileId,role:"specialist-agent",domain,
          name:info.name||agentKey,description:info.description||"",capabilities:Object.keys(info.capabilities||{}).sort()};
        if(typeof agent.receiveMessage==="function")return agent.receiveMessage(envelope.payload,{from:envelope.from,fromFileId:envelope.fromFileId,fromStableFileId:envelope.fromStableFileId,traceId:envelope.traceId});
        return {ok:true,status:"received",agentId:participantId,traceId:envelope.traceId};
      }
    });
    binding.participantIds.add(participantId);
    return {status:"registered",agentId:participantId,fileId,stableFileId,componentId:component.id};
  },

  bindMessageBus({messageBus,identityRegistry=null}={}) {
    if(!messageBus||typeof messageBus.register!=="function"||typeof messageBus.listParticipants!=="function") {
      throw new TypeError("messageBus must implement register() and listParticipants()");
    }
    const previous=this.messageBusBinding;
    if(previous&&previous.messageBus!==messageBus)this._clearMessageBusParticipants();
    this.messageBusBinding={
      messageBus,
      identityRegistry:identityRegistry||previous?.identityRegistry||null,
      participantIds:previous?.messageBus===messageBus?previous.participantIds:new Set()
    };
    const report={registered:[],skipped:[],errors:[]};
    for(const key of Object.keys(this.agents)){
      try{
        const result=this._registerAgentParticipant(key);
        if(result.status==="registered")report.registered.push(result);
        else if(result.status==="already-registered")report.skipped.push({...result,reason:"already registered"});
        else report.skipped.push(result);
      }catch(error){report.errors.push({agentId:"agent:"+key,error:error instanceof Error?error.message:String(error)});}
    }
    return report;
  },

  async load({rootDirectory=null,catalogIndexPath:catalogPath=catalogIndexPath,repositoryRoot:root=repositoryRoot,identityRegistry:providedIdentityRegistry=null}={}) {
    if (rootDirectory) throw new Error("AgentRegistry runtime discovery is index-only; use CATALOG/index.json.");
    this._clearMessageBusParticipants();
    const canLoadDefaultIdentity=root===repositoryRoot;
    let identityRegistry=providedIdentityRegistry||this.messageBusBinding?.identityRegistry||openMindCore.getService("fileIdentityRegistry");
    if(!identityRegistry&&canLoadDefaultIdentity)identityRegistry=new FileIdentityRegistry({repositoryRoot:root});
    if(identityRegistry&&identityRegistry.loaded!==true)await identityRegistry.load();
    if(identityRegistry){
      componentRegistry.setIdentityRegistry(identityRegistry);
      const existingIdentityRegistry=openMindCore.getService("fileIdentityRegistry");
      if(existingIdentityRegistry!==identityRegistry)openMindCore.registerService("fileIdentityRegistry",identityRegistry,{replace:Boolean(existingIdentityRegistry)});
      if(this.messageBusBinding)this.messageBusBinding.identityRegistry=identityRegistry;
    }
    componentRegistry.clear();
    for (const key of Object.keys(AgentMap)) delete AgentMap[key];
    for (const key of Object.keys(this.agents)) delete this.agents[key];
    for (const key of Object.keys(this.identities)) delete this.identities[key];
    for (const key of Object.keys(this.componentIds)) delete this.componentIds[key];

    const report = await componentRegistry.loadFromCatalog({catalogIndexPath:catalogPath,repositoryRoot:root,identityRegistry});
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
  getAgentIdentity(key) { return this.identities[key] || null; },
  listAgentIdentities() { return Object.values(this.identities).map(item => ({...item})).sort((a,b) => a.id.localeCompare(b.id)); },
  getCompetencyProfile(agentKey) { return defaultAgentCompetencyTraining.getProfile(agentKey); },
  getCompetencyStatus(agentKey) { return defaultAgentCompetencyTraining.getStatus(agentKey); },
  getCompetencyTrainingPlan(agentKey) { return defaultAgentCompetencyTraining.getTrainingPlan(agentKey); },
  getCompetencyContract(agentKey, options) { return defaultAgentCompetencyTraining.getCompetencyContract(agentKey, options); },
  getCompetencyCoverageReport() {
    return defaultAgentCompetencyTraining.auditRegistryComponents(componentRegistry.list({type:"agent"}));
  },
  listAgentSkills(agentKey) { return defaultAgentCompetencyTraining.listSkills(agentKey); },
  listAgentPrompts(agentKey) { return defaultAgentCompetencyTraining.listPrompts(agentKey); },
  getAgentSkill(skillId) { return defaultAgentCompetencyTraining.getSkill(skillId); },
  getAgentPrompt(promptId) { return defaultAgentCompetencyTraining.getPrompt(promptId); },
  getAgentTrainingBundle(agentKey) { return defaultAgentCompetencyTraining.getTrainingBundle(agentKey); },
  getAgentRuntimeBundle(agentKey, options) { return defaultAgentCompetencyTraining.getApprovedRuntimeBundle(agentKey, options); },
  listCompetencyContracts() {
    return defaultAgentCompetencyTraining.listAgentKeys().map(agentKey =>
      defaultAgentCompetencyTraining.getCompetencyContract(agentKey)
    );
  },
  buildCompetencyInstructions(agentKey, options) { return defaultAgentCompetencyTraining.buildInstructions(agentKey, options); },
  evaluateCompetencyCheckpoint(agentKey, report) { return defaultAgentCompetencyTraining.evaluateCheckpoint(agentKey, report); },

  getUniversalCompetencyCoverageReport() {
    return defaultNonGenerativeAICompetencyTraining.getCoverageReport();
  },
  getUniversalCompetencyTrainingPlan(targetId) {
    return defaultNonGenerativeAICompetencyTraining.getTrainingPlan(targetId);
  },
  getUniversalCompetencyStatus(targetId) {
    return defaultNonGenerativeAICompetencyTraining.getStatus(targetId);
  },
  buildUniversalTrainingGuide(targetId) {
    return defaultNonGenerativeAICompetencyTraining.buildTrainingGuide(targetId);
  },
  evaluateUniversalCompetencyCheckpoint(targetId, report) {
    return defaultNonGenerativeAICompetencyTraining.evaluateCheckpoint(targetId, report);
  },

  listCapabilities() {
    const components = componentRegistry.list({type:"agent",enabledOnly:true});
    const componentByAgentKey = new Map(components.map(component => [
      component.manifest.agent_key,
      component
    ]));
    return Object.entries(this.agents).flatMap(([agentKey,info]) =>
      Object.entries(info.capabilities || {}).map(([capability,methodName]) => ({
        capability,
        agentKey,
        agentName:info.name || agentKey,
        methodName,
        componentId:componentByAgentKey.get(agentKey)?.id || null,
        category:componentByAgentKey.get(agentKey)?.manifest.category || null,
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

  async dispatch(intent,payload={}, {agentKey,coreContext,core=null}={}) {
    const candidates = agentKey ? [[agentKey,this.agents[agentKey]]] : Object.entries(this.agents);
    for (const [key,info] of candidates) {
      if (!info) continue;
      const methodName = info.capabilities?.[intent];
      if (methodName) {
        const values = payload && typeof payload === "object" && !Array.isArray(payload)
          ? {...payload}
          : {input:payload};
        const selectedCore = core || values.core || coreContext?.core || openMindCore;
        const sharedContext = coreContext || values.coreContext ||
          selectedCore.createRunContext({principal:values.principal ?? null});
        const trainingTargetId="agent:"+key;
        const trainingPlan=defaultNonGenerativeAICompetencyTraining.getTrainingPlan(trainingTargetId);
        const trainingGuide=defaultNonGenerativeAICompetencyTraining.buildTrainingGuide(trainingTargetId);
        const skillPromptBundle=defaultAgentCompetencyTraining.getApprovedRuntimeBundle(key);
        const competencyTraining=Object.freeze({
          targetId:trainingTargetId,
          status:trainingPlan?.status||"CURRICULUM_NOT_AVAILABLE",
          plan:trainingPlan,
          instructions:trainingGuide,
          skillPromptBundle
        });
        return AgentMap[key][methodName]({
          ...values,
          competencyTraining,
          core:selectedCore,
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
    openAICompatible = null,
    generate = null,
    model = null,
    conversationOptions = {},
    planOperation = "generate-plan",
    planRequiredCapabilities = ["text-generation"],
    maxPlanSteps = 16,
    ...masterOptions
  } = options;
  if (!core || typeof core.createRunContext !== "function" ||
      typeof core.getService !== "function" || typeof core.registerService !== "function") {
    throw new TypeError("core must implement run contexts and shared services");
  }

  const [{OpenMindMaster},{GenerativePlanCreator},{ModelProviderRouter,GenerativeAI,GenerativeConversation}] = await Promise.all([
    import("./agent_pipeline_orchestrator/index.js"),
    import("./task_playbook_planner/index.js"),
    import("../data_and_model_adapters/model_provider_router/index.js")
  ]);

  if (providers !== null && !Array.isArray(providers)) throw new TypeError("providers must be an array");
  if (model !== null && model !== "openmind-om0") {
    throw new Error("Only the canonical openmind-om0 model is permitted.");
  }
  if (openAICompatible !== null) {
    throw new Error("OpenAI-compatible HTTP inference is disabled; use the native OpenMind OM-0 runtime.");
  }
  if (providedPlanCreator !== null || generate !== null) {
    throw new Error("Custom generation callbacks and planners are disabled; all generative reasoning must use the native OM-0 model.");
  }
  if (!conversationOptions || typeof conversationOptions !== "object" || Array.isArray(conversationOptions)) {
    throw new TypeError("conversationOptions must be an object");
  }
  for (const key of ["generativeAI", "model", "provider", "router"]) {
    if (Object.prototype.hasOwnProperty.call(conversationOptions, key)) {
      throw new Error("conversationOptions cannot override the canonical OM-0 inference service: " + key);
    }
  }
  if (providers?.some(provider => provider?.localOnly !== true || provider?.transport !== "native-stdio")) {
    throw new Error("Only OpenMind native stdio model providers are allowed; external and HTTP AI providers are disabled.");
  }
  if (providedRouter) {
    if (typeof providedRouter.list !== "function" || typeof providedRouter.invoke !== "function" ||
        typeof providedRouter.lockToSingleNativeOM0 !== "function") {
      throw new TypeError("modelProviderRouter must implement list() and invoke()");
    }
    const existing = providedRouter.list({enabledOnly:false});
    if (!Array.isArray(existing) || existing.length !== 1 ||
        existing[0]?.id !== "openmind-native-om0" ||
        existing[0]?.localOnly !== true || existing[0]?.transport !== "native-stdio" ||
        !Array.isArray(existing[0]?.models) || existing[0].models.length !== 1 ||
        existing[0].models[0] !== "openmind-om0") {
      throw new Error("The canonical runtime requires exactly one native stdio OM-0 provider.");
    }
  }
  const configuredProviders = [...(providers || [])];
  if (providers !== null && (configuredProviders.length !== 1 ||
      configuredProviders[0]?.id !== "openmind-native-om0" ||
      configuredProviders[0]?.localOnly !== true || configuredProviders[0]?.transport !== "native-stdio" ||
      !Array.isArray(configuredProviders[0]?.models) || configuredProviders[0].models.length !== 1 ||
      configuredProviders[0].models[0] !== "openmind-om0")) {
    throw new Error("The canonical runtime requires exactly one native stdio OM-0 provider.");
  }

  let router = providedRouter || core.getService("modelProviderRouter");
  if (!router && configuredProviders.length === 0) {
    throw new Error("A single native openmind-om0 provider is required; a model-less Master is not a valid runtime.");
  }
  if (router && configuredProviders.length) {
    throw new Error("Supply the existing canonical OM-0 router or its provider, not both.");
  }
  if (router) {
    if (typeof router.list !== "function" || typeof router.invoke !== "function" ||
        typeof router.lockToSingleNativeOM0 !== "function") {
      throw new TypeError("modelProviderRouter must implement list() and invoke()");
    }
    const registered = router.list({enabledOnly:false});
    if (!Array.isArray(registered) || registered.length !== 1 ||
        registered[0]?.id !== "openmind-native-om0" ||
        registered[0]?.localOnly !== true ||
        registered[0]?.transport !== "native-stdio" ||
        !Array.isArray(registered[0]?.models) ||
        registered[0].models.length !== 1 ||
        registered[0].models[0] !== "openmind-om0") {
      throw new Error("The single-intelligence runtime requires exactly one native local OM-0 provider; alternate providers are disabled.");
    }
  }
  if (masterOptions.id !== undefined && masterOptions.id !== "openmind-master") {
    const error = new Error("Only the canonical openmind-master identity is permitted.");
    error.code = "SINGLE_INTELLIGENCE_ONLY";
    throw error;
  }
  if (!router && configuredProviders.length) router = new ModelProviderRouter({providers:configuredProviders});
  else if (router && configuredProviders.length) {
    throw new Error("Additional model providers are disabled in the single-intelligence runtime.");
  }

  const selectedModel = model || "openmind-om0";
  if (router) {
    if (typeof router.invoke !== "function" || typeof router.lockToSingleNativeOM0 !== "function") {
      throw new TypeError("modelProviderRouter must implement invoke() and lockToSingleNativeOM0()");
    }
    router.lockToSingleNativeOM0();
    core.registerService("modelProviderRouter",router,{
      replace:core.getService("modelProviderRouter") !== null
    });
    const generativeAI = new GenerativeAI({router,model:selectedModel});
    core.registerService("generativeAI",generativeAI,{
      replace:core.getService("generativeAI") !== null
    });
    const conversation = new GenerativeConversation({generativeAI,...conversationOptions});
    core.registerService("generativeConversation",conversation,{
      replace:core.getService("generativeConversation") !== null
    });
  }

  const planCreator = providedPlanCreator || new GenerativePlanCreator({
    generate,
    modelProviderRouter:router,
    operation:planOperation,
    requiredCapabilities:planRequiredCapabilities,
    maxSteps:maxPlanSteps,
    model:selectedModel
  });
  return new OpenMindMaster({...masterOptions,registry,core,planCreator});
}

export async function dispatchDetectedIntent(text,payload={}) {
  const detected = AgentRegistry.detectIntent(text);
  if (!detected) return null;
  const result = await AgentRegistry.dispatch(detected.intent,payload,{agentKey:detected.agentKey});
  return {...detected,result};
}


/**
 * Deprecated compatibility entrypoint. Independent Master networks are disabled.
 * Use createOpenMindMaster() to obtain the single canonical intelligence core.
 */
export async function createOpenMindMasterNetwork() {
  const error = new Error("Independent Master networks are disabled. OpenMind uses one OpenMindMaster.");
  error.code = "SINGLE_INTELLIGENCE_ONLY";
  throw error;
}
