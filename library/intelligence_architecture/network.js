import { NonGenerativeAIRegistry } from "../ai_systems/index.js";
import { ExpertRegistry } from "../expert_systems/index.js";
import { createCapabilityRegistry } from "../capabilities/index.js";
import { registerVietnameseLiteratureExperts } from "../expert_systems/vietnamese_literature.js";

const asArray = value => Array.isArray(value) ? value : [];
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const entityId = (type, id) => type + ":" + String(id);
const slugId = value => String(value ?? "unknown").normalize("NFKD").replace(/\p{M}/gu,"").toLocaleLowerCase().replace(/[^a-z0-9._-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,180) || "unknown";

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

  const declaration = catalogs.systemManifest || null;
  add("system","openmind",{
    name:declaration?.name || "OpenMind",
    status:declaration?.status || "RUNTIME_SYSTEM_GRAPH",
    available:true,
    source:"CATALOG/system-manifest.json",
    description:declaration?.purpose || "Unified declaration of OpenMind entities and runtime relationships.",
    metadata:{manifestId:declaration?.id || "openmind-universal-system-manifest",schemaVersion:declaration?.schema_version || 1}
  });
  if (declaration?.authoritative_sources && isRecord(declaration.authoritative_sources)) {
    for (const [sourceId,path] of Object.entries(declaration.authoritative_sources)) {
      add("registry",slugId(sourceId),{
        name:sourceId,
        status:"AUTHORITATIVE_SOURCE_REFERENCE",
        available:false,
        source:String(path),
        metadata:{sourcePath:String(path),declarationOnly:true}
      });
      edge("system:openmind","registry:"+slugId(sourceId),"governed_by");
    }
  }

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



  // Explicit Skill and Prompt identities, with one-to-one bot pairings.
  const skillPromptRegistry = catalogs.botSkillPromptRegistry || null;
  for (const pair of asArray(skillPromptRegistry?.entries)) {
    if (!pair?.botId || !pair.skillId || !pair.promptId) continue;
    const pairStatus = String(pair.status || skillPromptRegistry.status || "DECLARED").toLocaleUpperCase().replace(/[^A-Z0-9]+/g,"_");
    add("skill",pair.skillId,{
      name:pair.skillId,status:pairStatus,available:false,source:pair.skillPath || "agents/bots/skill-prompt-registry.json",
      metadata:{botId:pair.botId,scope:pair.scope || "task_bot",pairedPromptId:pair.promptId}
    });
    add("prompt",pair.promptId,{
      name:pair.promptId,status:pairStatus,available:false,source:pair.promptPath || "agents/bots/skill-prompt-registry.json",
      metadata:{botId:pair.botId,scope:pair.scope || "task_bot",pairedSkillId:pair.skillId}
    });
    add("skill_prompt_pair",pair.botId,{
      name:"Skill/Prompt pair for "+pair.botId,status:pairStatus,available:false,
      source:"agents/bots/skill-prompt-registry.json",
      metadata:{botId:pair.botId,skillId:pair.skillId,promptId:pair.promptId,reviewStatus:pair.status || null}
    });
    edge("skill_prompt_pair:"+pair.botId,"skill:"+pair.skillId,"paired_with");
    edge("skill_prompt_pair:"+pair.botId,"prompt:"+pair.promptId,"paired_with");
    edge("bot:"+pair.botId,"skill:"+pair.skillId,"has_skill");
    edge("bot:"+pair.botId,"prompt:"+pair.promptId,"uses_prompt");
    edge("bot:"+pair.botId,"skill_prompt_pair:"+pair.botId,"paired_with");
  }

  // Native ML algorithms are declared separately from generative foundation models.
  const mlRegistry = catalogs.machineLearningRegistry || null;
  for (const id of asArray(mlRegistry?.machine_learning_modules)) {
    if (typeof id !== "string" || !id) continue;
    add("ml_algorithm",id,{
      name:id,status:"NATIVE_ML_MODULE_DECLARED",available:false,
      source:"library/machine_learning/registry.json",
      metadata:{algorithmFamily:"non-generative-machine-learning"}
    });
    if (componentById.has(id)) edge("ml_algorithm:"+id,"component:"+id,"implemented_by");
  }
  for (const [id,path] of Object.entries(mlRegistry?.related_modules || {})) {
    if (!path) continue;
    add("ml_related_module",slugId(id),{
      name:id,status:id.includes("optional") ? "OPTIONAL_ADAPTER_GATE" : "RELATED_NATIVE_MODULE",
      available:false,source:String(path),metadata:{registryKey:id}
    });
    const relatedComponentId=String(path).replace(/\\/+$/,"").split("/").at(-1).replace(/_/g,"-");
    if (componentById.has(relatedComponentId)) edge("ml_related_module:"+slugId(id),"component:"+relatedComponentId,"uses_component");
  }

  // Curricula declare training targets and expected competencies; they do not certify trained weights.
  const curriculumDefinitions = [
    {key:"generalAgentCurriculum",kind:"primary-agent",targetType:"master",targetId:"openmind-primary",competencyField:"competencies"},
    {key:"agentCompetencyCurriculum",kind:"task-bot",targetType:"bot",targetField:"agents",competencyField:"sharedCompetencies"},
    {key:"registeredAgentCurriculum",kind:"registered-agent",targetType:"agent",targetField:"agents",competencyField:"sharedCompetencies"}
  ];
  for (const definition of curriculumDefinitions) {
    const curriculum=catalogs[definition.key];
    if (!curriculum || typeof curriculum.id!=="string") continue;
    const curriculumNodeId=slugId(curriculum.id);
    add("training_framework",curriculumNodeId,{
      name:curriculum.id,status:String(curriculum.status || "CURRICULUM_DECLARED"),
      available:false,
      source:definition.key==="generalAgentCurriculum"
        ? "library/agent_systems/general_agent_competency_framework/curriculum.json"
        : definition.key==="agentCompetencyCurriculum"
          ? "library/agent_systems/agent_competency_framework/competency-curriculum.json"
          : "library/agent_systems/registered_agent_competency_training/curriculum.json",
      description:curriculum.description || "",
      metadata:{scope:definition.kind,version:curriculum.version || curriculum.schemaVersion || null,trainingEvidenceVerified:false}
    });
    if (definition.targetType==="master") edge("master:"+definition.targetId,"training_framework:"+curriculumNodeId,"guided_by");
    const competencies=asArray(curriculum[definition.competencyField]);
    for (const item of competencies) {
      if (!item?.id) continue;
      const competencyId=curriculumNodeId+"."+slugId(item.id);
      add("competency",competencyId,{
        name:item.name || item.id,status:"CURRICULUM_OBJECTIVE_DECLARED",available:false,
        source:curriculum.id,
        description:asArray(item.objectives).join(" "),
        metadata:{competencyId:item.id,objectiveCount:asArray(item.objectives).length,assessmentCount:asArray(item.assessment).length}
      });
      edge("training_framework:"+curriculumNodeId,"competency:"+competencyId,"contains_competency");
    }
    const profiles=curriculum[definition.targetField] || null;
    if (profiles && isRecord(profiles)) {
      for (const [targetId,profile] of Object.entries(profiles)) {
        const targetNode=definition.targetType+":"+targetId;
        const profileId=slugId(definition.kind+"-"+targetId);
        add("training_profile",profileId,{
          name:definition.kind+" profile for "+targetId,
          status:"CURRICULUM_DECLARED_TRAINING_NOT_VERIFIED",
          available:false,source:curriculum.id,
          description:profile?.specialty || "",
          metadata:{targetId,specialty:profile?.specialty || null,moduleCount:asArray(profile?.modules).length,trainingEvidenceVerified:false}
        });
        edge("training_profile:"+profileId,"training_framework:"+curriculumNodeId,"guided_by");
        edge(targetNode,"training_profile:"+profileId,"has_training_profile");
        for (const module of asArray(profile?.modules)) {
          if (!module?.id) continue;
          const moduleId=profileId+"."+slugId(module.id);
          add("training_module",moduleId,{
            name:module.id,status:"CURRICULUM_MODULE_DECLARED",available:false,
            source:curriculum.id,
            description:asArray(module.objectives).join(" "),
            metadata:{targetId,moduleId:module.id,assessmentCount:asArray(module.assessment).length}
          });
          edge("training_profile:"+profileId,"training_module:"+moduleId,"has_training_module");
        }
      }
    }
  }

  // Pinned source repositories and submodules remain reference identities, not executable components.
  const identityNetwork = catalogs.identityNetwork || null;
  for (const item of asArray(identityNetwork?.submodules)) {
    if (!item?.path) continue;
    const id=slugId(item.path);
    add("submodule",id,{
      name:item.name || item.path,
      status:item.content_review_status || "GITLINK_REFERENCE_ONLY",
      available:false,source:item.path,
      description:item.repository_url || "",
      metadata:{
        canonicalId:item.id || null,path:item.path,pinnedCommit:item.pinned_commit || null,
        treeEntries:item.tree_inventory?.entry_count ?? null,
        internalFilesCatalogued:item.tree_inventory?.file_count ?? null,
        contentReviewStatus:item.content_review_status || "UNKNOWN",
        runtimeUse:"NOT_INFERRED_FROM_GITLINK"
      }
    });
  }
  const sourceRepositories=Array.isArray(catalogs.repositories) ? catalogs.repositories : asArray(catalogs.repositories?.repositories);
  for (const item of sourceRepositories) {
    if (!item || typeof item!=="object") continue;
    const id=slugId(item.id || item.repository || item.name);
    add("source_repository",id,{
      name:item.name || item.repository || id,
      status:item.status || "REFERENCE_ONLY",available:false,
      source:item.repository || item.source_path || "CATALOG/repositories.json",
      description:item.function || item.description || "",
      metadata:{license:item.license || null,reviewStatus:item.review_status || null}
    });
  }

  // Proposal and historical catalogs are declared explicitly but cannot become runtime capabilities through this graph.
  for (const item of asArray(catalogs.expandedCapabilities?.capabilities)) {
    if (!item?.id) continue;
    const id=slugId(item.id);
    add("catalog_capability",id,{
      name:item.name || item.id,status:item.status || "CATALOG_ONLY",
      available:false,source:"CATALOG/expanded-capabilities.json",
      description:item.description || item.purpose || "",
      metadata:{operations:asArray(item.operations),referenceOnly:true}
    });
  }
  for (const item of asArray(catalogs.futureAgentRoles?.roles)) {
    if (!item?.id) continue;
    const id=slugId(item.id);
    add("future_agent_role",id,{
      name:item.name || item.id,status:item.implementation_status || "PROPOSED_ROLE_NOT_IMPLEMENTED",
      available:false,source:"CATALOG/future-agent-roles.json",
      description:item.description_vi || item.description || "",
      metadata:{referenceOnly:true}
    });
  }
  const historicalModules=asArray(catalogs.historicalModules?.modules);
  for (const item of historicalModules) {
    if (!item?.id) continue;
    const id=slugId(item.id);
    add("historical_module",id,{
      name:item.name || item.id,status:item.status || "HISTORICAL_REFERENCE_ONLY",
      available:false,source:item.library_path || "CATALOG/modules.json",
      description:item.description || "",
      metadata:{primaryCategory:item.primary_category || null,referenceOnly:true}
    });
  }
  for (const item of asArray(catalogs.metadataFields?.fields)) {
    if (!item?.key) continue;
    const id=slugId(item.key);
    add("metadata_field",id,{
      name:item.key,status:"METADATA_SCHEMA_DECLARATION",available:false,
      source:"CATALOG/ai-metadata-fields.json",
      description:item.description || "",
      metadata:{dataType:item.type || null,classification:item.classification || null}
    });
  }
  for (const item of asArray(catalogs.integratedEcosystem?.catalogs)) {
    if (!item?.id) continue;
    add("integrated_catalog",slugId(item.id),{
      name:item.title || item.id,status:item.activation_state || "REFERENCE_ONLY",
      available:false,source:"CATALOG/integrated-ecosystem-registry.json",
      description:item.description || "",
      metadata:{catalogId:item.id}
    });
  }
  for (const item of asArray(catalogs.gdscriptModules?.modules)) {
    if (!item?.id) continue;
    add("gdscript_module",slugId(item.id),{
      name:item.name || item.id,status:item.status || "GDSCRIPT_CATALOG_ONLY",
      available:false,source:"CATALOG/gdscript-support-modules.json",
      description:item.description || "",
      metadata:{runtime:"Godot/GDScript",referenceOnly:true}
    });
  }

  // Add every parent-repository file when the live file-identity ledger is loaded.
  const fileIdentityRegistry=core?.getService?.("fileIdentityRegistry") || null;
  const fileNodeByPath=new Map();
  let registeredFileCount=0;
  if (fileIdentityRegistry?.loaded===true && typeof fileIdentityRegistry.list==="function") {
    for (const file of fileIdentityRegistry.list()) {
      if (!file?.path || !file?.stable_id) continue;
      const fileNodeId=slugId(file.stable_id);
      add("file",fileNodeId,{
        name:file.path,status:"FILE_IDENTITY_REGISTERED",available:false,
        source:file.path,
        description:file.role || "",
        metadata:{
          stableId:file.stable_id,canonicalFileId:file.file_id,path:file.path,
          entityClass:file.entity_class,domain:file.domain,lifecycleState:file.lifecycle_state,
          componentId:file.component_id || null,ownerId:file.owner?.owner_id || null,
          provenanceKind:file.provenance?.origin_kind || null,
          reviewRequired:file.review_required === true
        }
      });
      fileNodeByPath.set(file.path,"file:"+fileNodeId);
      registeredFileCount+=1;
      if (file.component_id) edge("file:"+fileNodeId,"component:"+file.component_id,"belongs_to");
    }
    for (const file of fileIdentityRegistry.list()) {
      const fileNode=fileNodeByPath.get(file.path);
      if (!fileNode) continue;
      for (const ownerId of asArray(file.owner?.owner_ids)) {
        if (has(ownerId)) edge(fileNode,ownerId,"owned_by");
      }
      for (const relation of asArray(file.composability?.composable_with)) {
        const targetType=relation.target_type;
        const targetId=relation.target_id;
        if (["component","agent","bot","master","core","capability"].includes(targetType) && typeof targetId==="string") {
          edge(fileNode,entityId(targetType,targetId),"can_compose_with");
        }
      }
      for (const sourcePath of asArray(file.provenance?.source_paths)) {
        const sourceNode=fileNodeByPath.get(sourcePath);
        if (sourceNode && sourceNode!==fileNode) edge(fileNode,sourceNode,"derived_from");
      }
    }
  }

  // Runtime services and message-bus participants are observed, never inferred from catalog declarations.
  const services=core?.listServices?.();
  if (services && typeof services[Symbol.iterator]==="function") {
    for (const [serviceName,service] of services) {
      const serviceId=slugId(serviceName);
      add("service",serviceId,{
        name:serviceName,status:service ? "CONFIGURED_IN_CORE" : "EMPTY_SERVICE_SLOT",
        available:Boolean(service),source:service?.constructor?.name || "Core service registry",
        metadata:{serviceName,implementation:service?.constructor?.name || null}
      });
      edge("runtime:openmind-generative-runtime","service:"+serviceId,"uses_service");
    }
  }
  const messageBus=core?.getService?.("identityMessageBus") || runtime.masterCouncil?.messageBus || null;
  const participants=asArray(messageBus?.listParticipants?.());
  for (const participant of participants) {
    if (!participant?.id) continue;
    const participantId=slugId(participant.id);
    add("participant",participantId,{
      name:participant.id,status:"REGISTERED_ON_IDENTITY_MESSAGE_BUS",available:true,
      source:participant.fileId || participant.stableFileId || "IdentityMessageBus",
      metadata:{participantId:participant.id,role:participant.role || null,domain:participant.domain || null,
        allowedTypes:asArray(participant.allowedTypes),eventTypes:asArray(participant.eventTypes)}
    });
    const [kind,rawId]=String(participant.id).split(":");
    if (kind==="om-master") edge("participant:"+participantId,"master:"+rawId,"represents");
    else if (kind==="agent") edge("participant:"+participantId,"agent:"+rawId,"represents");
    else if (kind==="bot") edge("participant:"+participantId,"bot:"+rawId,"represents");
  }

  for (const profile of masters) if (profile.core_id) edge("master:"+profile.id,"core:"+profile.core_id,"operates_in");
  for (const profile of asArray(index.core_profiles)) if (profile.parent) edge("core:"+profile.id,"core:"+profile.parent,"inherits_from");

  for (const descriptor of componentDescriptors) {
    for (const dependency of asArray(descriptor.dependencies)) {
      if (componentById.has(dependency)) edge("component:"+descriptor.id,"component:"+dependency,"depends_on");
    }
  }

  for (const node of graph.list()) {
    if (node.id!=="system:openmind") graph.connect({
      from:"system:openmind",to:node.id,relation:"declares",
      metadata:{manifestId:declaration?.id || "openmind-universal-system-manifest"}
    });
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
    getSystemManifest:() => ({
      schemaVersion:declaration?.schema_version || 1,
      id:declaration?.id || "openmind-universal-system-manifest",
      name:declaration?.name || "OpenMind",
      status:declaration?.status || "RUNTIME_SYSTEM_GRAPH",
      authoritativeSources:declaration?.authoritative_sources || {},
      graph:graph.toJSON(),
      summary:{
        ...graph.summary(),
        declaredFileIdentities:registeredFileCount,
        fileIdentityStatus:fileIdentityRegistry?.loaded===true ? "LIVE_FILE_IDENTITY_REGISTRY" : "DECLARATION_ONLY_FILE_IDENTITY",
        submoduleGitlinks:asArray(identityNetwork?.submodules).length,
        botSkillPromptPairs:asArray(skillPromptRegistry?.entries).length
      }
    }),
    declarationSummary:() => ({
      manifestId:declaration?.id || "openmind-universal-system-manifest",
      status:declaration?.status || "RUNTIME_SYSTEM_GRAPH",
      ...graph.summary(),
      declaredFileIdentities:registeredFileCount,
      fileIdentityStatus:fileIdentityRegistry?.loaded===true ? "LIVE_FILE_IDENTITY_REGISTRY" : "DECLARATION_ONLY_FILE_IDENTITY",
      submoduleGitlinks:asArray(identityNetwork?.submodules).length,
      botSkillPromptPairs:asArray(skillPromptRegistry?.entries).length
    }),
    toJSON:() => graph.toJSON()
  });
}
