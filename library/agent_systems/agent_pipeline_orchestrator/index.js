import {ResponseNormalizer} from "../../output_processing/response_normalizer/index.js";
import {normalizeVietnameseText} from "../../input_processing/text_preprocessor/index.js";
import {HostAgent} from "../host_agent/index.js";
import {openMindCore} from "../../core_systems/component_registry.js";
import {IdentityMessageBus} from "../../core_systems/identity_message_bus.js";

function isRecord(value) {
 return value !== null && typeof value === "object" && !Array.isArray(value);
}

export class AgentPipelineOrchestrator {
 constructor({registry,normalizer=ResponseNormalizer}={}) {
  if(!registry||typeof registry.dispatch!=="function"||typeof registry.detectIntent!=="function")throw new TypeError("registry must implement detectIntent() and dispatch()");
  this.registry=registry;this.normalizer=normalizer;
 }
 async dispatch(text,payload={}, {intent=null,agentKey=null}={}) {
  const original=String(text||"");
  const detected=intent?{intent,agentKey}:(this.registry.detectIntent(original)||this.registry.detectIntent(normalizeVietnameseText(original)));
  if(!detected?.intent)return {ok:false,route:null,result:this.normalizer.normalize(null)};
  try {
   const raw=await this.registry.dispatch(detected.intent,{...payload,text:original},{agentKey:agentKey||detected.agentKey});
   return {ok:true,route:detected,result:this.normalizer.normalize(raw,{fallbackSource:detected.agentKey||"agent"})};
  } catch(error) {
   return {ok:false,route:detected,error:error instanceof Error?error.message:String(error),result:this.normalizer.normalize({answer:"",source:"error",meta:[]})};
  }
 }
 async runPipeline(stages,initialPayload={}, {mode="sequential",stopOnError=false}={}) {
  if(!Array.isArray(stages))throw new TypeError("stages must be an array");
  if(!["sequential","parallel"].includes(mode))throw new TypeError("mode must be sequential or parallel");
  const context={...initialPayload},results=[];
  const runStage=async(stage,payload)=>{
   if(!stage||typeof stage!=="object"||typeof stage.intent!=="string"||!stage.intent)return {id:stage?.id??null,status:"rejected",error:"stage requires an intent"};
   try {
    const raw=await this.registry.dispatch(stage.intent,{...payload,...(stage.payload||{})},{agentKey:stage.agentKey});
    const result=this.normalizer.normalize(raw,{fallbackSource:stage.agentKey||"agent"});
    if(stage.outputKey&&mode==="sequential")context[stage.outputKey]=result;
    return {id:stage.id??stage.intent,intent:stage.intent,agentKey:stage.agentKey||null,status:"fulfilled",result};
   } catch(error){return {id:stage?.id??stage.intent,intent:stage.intent,agentKey:stage.agentKey||null,status:"rejected",error:error instanceof Error?error.message:String(error)};}
  };
  if(mode==="parallel")results.push(...await Promise.all(stages.map(stage=>runStage(stage,{...context}))));
  else {
   for(const stage of stages){const outcome=await runStage(stage,context);results.push(outcome);if(stopOnError&&outcome.status==="rejected")break;}
   while(results.length<stages.length)results.push({id:stages[results.length]?.id??null,status:"skipped",reason:"stopped-after-error"});
  }
  return {ok:results.every(item=>item.status==="fulfilled"),mode,results,context};
 }
}

/**
 * Single master above the live capability index, shared core and HostAgent.
 * Generated plans are drafts until a trusted verifier approves them.
 */
export class OpenMindMaster {
 constructor({
  id="openmind-master",
  registry,
  core=openMindCore,
  planCreator,
  capabilityCategories=null,
  capabilityPatterns=null,
  authorizeCapability=async()=>false,
  resolveCapabilityPolicy=()=>null,
  verifyPlanApproval=async()=>false,
  verifyApproval=null,
  experienceArchive=null,
  scopeRouter=null,
  safetyInvariantChecker=null,
  auditLogger=null,
  maxConcurrency=4,
  timeoutMs=0
 }={}) {
  if(typeof id!=="string"||!id.trim())throw new TypeError("master id is required");
  if(id.trim()!=="openmind-master") {
   const error=new Error("Only one canonical OpenMindMaster identity is permitted.");
   error.code="SINGLE_INTELLIGENCE_ONLY";
   throw error;
  }
  if(capabilityCategories!==null&&(!Array.isArray(capabilityCategories)||!capabilityCategories.every(x=>typeof x==="string"&&x.trim())))throw new TypeError("capabilityCategories must be null or strings");
  if(capabilityPatterns!==null&&(!Array.isArray(capabilityPatterns)||!capabilityPatterns.every(x=>typeof x==="string"&&x.trim())))throw new TypeError("capabilityPatterns must be null or strings");
  if(!registry||typeof registry.listCapabilities!=="function"||typeof registry.dispatch!=="function") {
   throw new TypeError("registry must provide listCapabilities() and dispatch()");
  }
  if(!core||typeof core.createRunContext!=="function")throw new TypeError("core must implement createRunContext()");
  if(!planCreator||typeof planCreator.create!=="function")throw new TypeError("planCreator must implement create()");
  if(typeof authorizeCapability!=="function")throw new TypeError("authorizeCapability must be a function");
  if(typeof resolveCapabilityPolicy!=="function")throw new TypeError("resolveCapabilityPolicy must be a function");
  if(typeof verifyPlanApproval!=="function")throw new TypeError("verifyPlanApproval must be a function");
  if(verifyApproval!==null&&typeof verifyApproval!=="function")throw new TypeError("verifyApproval must be a function or null");
  this.id=id.trim();
  this.singleIntelligenceCore = true;
  this.registry=registry;
  this.core=core;
  this.capabilityCategories=capabilityCategories===null?null:new Set(capabilityCategories.map(x=>x.trim()));
  this.capabilityPatterns=(capabilityPatterns||[]).map(x=>x.trim().toLocaleLowerCase());
  this.planCreator=planCreator;
  this.authorizeCapability=authorizeCapability;
  this.resolveCapabilityPolicy=resolveCapabilityPolicy;
  this.verifyPlanApproval=verifyPlanApproval;
  this.verifyApproval=verifyApproval;
  this.hostOptions={experienceArchive,scopeRouter,safetyInvariantChecker,auditLogger,maxConcurrency,timeoutMs};
 }

 async _preparePlan(goal,{principal=null,signal=null,requestId=null,metadata={}}={}) {
  const normalizedGoal=typeof goal==="string"?{text:goal}:goal;
  if(!isRecord(normalizedGoal))throw new TypeError("goal must be an object or string");
  const allCapabilities=this.registry.listCapabilities();
  const availableCapabilities=allCapabilities.filter(item=>{
   const categoryAllowed=!this.capabilityCategories||this.capabilityCategories.has(item.category);
   const haystack=[item.capability,item.description,item.category,item.agentKey].filter(Boolean).join(" ").toLocaleLowerCase();
   const patternAllowed=!this.capabilityPatterns.length||this.capabilityPatterns.some(pattern=>haystack.includes(pattern));
   return categoryAllowed&&patternAllowed;
  });
  const coreContext=this.core.createRunContext({principal,requestId,signal,metadata:{...metadata,master:this.id}});
  const generated=await this.planCreator.create({
   goal:normalizedGoal,
   availableCapabilities,
   signal,
   coreContext
  });
  return {
   result:{
    ...generated,
    master:{
     id:this.id,
     core:this.core.id || "openmind-core",
     planner:"generative-plan-creator",
     availableAgentCount:new Set(availableCapabilities.map(item=>item.agentKey)).size,
     availableCapabilityCount:availableCapabilities.length
    }
   },
   coreContext,
   goal:normalizedGoal
  };
 }

 async plan(goal={},options={}) {
  return (await this._preparePlan(goal,options)).result;
 }

 async run(goal={},{
  principal,
  input=null,
  context={},
  signal=null,
  requestId=null,
  planApproval=null,
  runId,
  taskId,
  stopOnError=true,
  retryDelayMs=0,
  evaluation,
  artifactRefs=[]
 }={}) {
  const prepared=await this._preparePlan(goal,{principal,signal,requestId});
  const draft=prepared.result;
  if(!draft.ok)return draft;

  let planApproved=false;
  try {
   planApproved=await this.verifyPlanApproval({
    principal,
    approval:planApproval,
    goal:prepared.goal,
    intent:draft.intent,
    plan:draft.plan
   })===true;
  } catch {
   planApproved=false;
  }
  if(!planApproved) {
   return {
    ok:false,
    status:"approval_required",
    code:"GENERATED_PLAN_REVIEW_REQUIRED",
    plan:draft.plan,
    summary:draft.summary,
    rationale:draft.rationale,
    master:draft.master
   };
  }

  const steps=draft.plan.nodes;
  const capabilities=[...new Set(steps.map(step=>step.capability))];
  const capabilityHandlers=new Map();
  const capabilityPolicies=new Map();

  for(const capability of capabilities) {
   capabilityHandlers.set(capability,async execution=>{
    const agentPayload=isRecord(execution.input)?{...execution.input}:{input:execution.input};
    return this.registry.dispatch(capability,{
     ...agentPayload,
     goal:prepared.goal,
     principal:execution.principal,
     intent:execution.intent,
     context:execution.context,
     dependencies:execution.dependencies,
     results:execution.results,
     signal:execution.signal,
     core:this.core,
     coreContext:prepared.coreContext,
     task:{
      runId:execution.runId,
      taskId:execution.taskId,
      stepId:execution.stepId,
      capability,
      agentKey:execution.agentKey
     }
    },{
     agentKey:execution.agentKey,
     coreContext:prepared.coreContext
    });
   });

   const agentKeys=[...new Set(steps.filter(step=>step.capability===capability).map(step=>step.agentKey).filter(Boolean))];
   try {
    const policy=await this.resolveCapabilityPolicy({capability,agentKeys,principal,plan:draft.plan});
    if(policy&&["read","write"].includes(policy.effect))capabilityPolicies.set(capability,{effect:policy.effect});
   } catch {
    // Missing/failed policy resolution is intentionally left absent; HostAgent denies it.
   }
  }

  const playbook={
   id:"generated-"+draft.intent,
   version:"1.0.0",
   description:draft.summary||"Plan generated by OpenMind Master and approved for review.",
   intents:[draft.intent],
   capabilities,
   steps:steps.map(step=>({
    id:step.id,
    capability:step.capability,
    ...(step.agentKey?{agentKey:step.agentKey}:{}),
    dependsOn:[...step.dependsOn],
    requiresApproval:step.requiresApproval
   }))
  };

  const host=new HostAgent({
   playbooks:[playbook],
   capabilityHandlers,
   capabilityPolicies,
   authorizeCapability:this.authorizeCapability,
   ...(this.verifyApproval ? {verifyApproval:this.verifyApproval} : {}),
   ...this.hostOptions
  });
  const result=await host.run({intent:draft.intent,requestedCapabilities:capabilities},{
   principal,input,context,signal,runId,taskId,stopOnError,retryDelayMs,
   evaluation,artifactRefs,coreContext:prepared.coreContext
  });
  return {
   ...result,
   master:{
    ...draft.master,
    planStatus:"approved",
    executor:"host-agent",
    sharedContextAttached:true
   }
  };
 }
}

/**
 * One primary coordinator with any number of keyword-routed specialist Masters.
 * Every Master still validates plans against the live capability registry.
 */
/**
 * Legacy compatibility symbol. Multi-Master execution is intentionally disabled.
 * All planning and execution must use the single OpenMindMaster instance.
 */
export class OpenMindMasterCouncil {
  constructor() {
    const error = new Error("Master Council is disabled. OpenMind uses one intelligence core.");
    error.code = "SINGLE_INTELLIGENCE_ONLY";
    throw error;
  }
}

export default AgentPipelineOrchestrator;
