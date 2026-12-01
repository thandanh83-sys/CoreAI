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
export class OpenMindMasterCouncil {
 constructor({primary,id="openmind-master-council",specialists=[],messageBus=null,identityRegistry=null,maxParallelMasters=3,messageTimeoutMs=15000}={}){
  if(!primary||typeof primary.plan!=="function"||typeof primary.run!=="function")throw new TypeError("primary Master must implement plan() and run()");
  if(!Number.isSafeInteger(maxParallelMasters)||maxParallelMasters<1)throw new RangeError("maxParallelMasters must be positive");
  if(!Number.isFinite(messageTimeoutMs)||messageTimeoutMs<1)throw new RangeError("messageTimeoutMs must be positive");
  this.id=id;this.primaryId=primary.id||"openmind-master";this.masters=new Map();this.identityRegistry=identityRegistry;
  this.messageBus=messageBus||new IdentityMessageBus({identityRegistry});this.maxParallelMasters=maxParallelMasters;this.messageTimeoutMs=messageTimeoutMs;
  this.register(primary,{id:this.primaryId,role:"primary",priority:0,keywords:[],domain:"global"});
  for(const item of specialists){if(!item||!item.master)throw new TypeError("specialists must contain Master registrations");this.register(item.master,item);}
  this.primary=this.masters.get(this.primaryId).master;
 }
 register(master,{id=master?.id,role="specialist",priority=0,keywords=[],domain=null,fileId="om-file:library/agent_systems/agent_pipeline_orchestrator/index.js"}={}){
  if(!master||typeof master.plan!=="function"||typeof master.run!=="function")throw new TypeError("Master must implement plan() and run()");
  if(typeof id!=="string"||!id.trim())throw new TypeError("Master id is required");
  const normalizedRole=role==="secondary"?"specialist":role;
  if(!["primary","specialist"].includes(normalizedRole))throw new TypeError("Master role must be primary or secondary");
  if(!Number.isSafeInteger(priority))throw new TypeError("Master priority must be a safe integer");
  if(!Array.isArray(keywords)||!keywords.every(x=>typeof x==="string"&&x.trim()))throw new TypeError("Master keywords must be non-empty strings");
  if(this.masters.has(id))throw new Error("Duplicate Master id: "+id);
  if(normalizedRole==="primary"&&[...this.masters.values()].some(x=>x.role==="primary"))throw new Error("Master council already has a primary");
  const domainName=typeof domain==="string"&&domain.trim()?domain.trim():id.replace(/-master$/,"");
  const parentId=normalizedRole==="primary"?null:this.primaryId;
  const stableFileId=this.identityRegistry?.get(fileId)?.stable_id||null;
  const record=Object.freeze({id,role:normalizedRole,tier:normalizedRole==="primary"?"primary":"secondary",parentId,priority,keywords:Object.freeze(keywords.map(x=>x.trim())),domain:domainName,fileId,stableFileId,master});
  this.masters.set(id,record);if(normalizedRole==="primary"){this.primaryId=id;this.primary=master;}
  this.messageBus.register({id:"om-master:"+id,fileId,role:"master-"+record.tier,domain:domainName,
   allowedTypes:["master.describe","master.plan","master.run","master.message"],eventTypes:["master.broadcast"],handler:envelope=>this._handleMasterMessage(record,envelope)});
  return id;
 }
 async _handleMasterMessage(record,envelope){
  const master=record.master,payload=envelope.payload||{};
  if(envelope.type==="master.describe")return {id:record.id,role:record.role,tier:record.tier,parentId:record.parentId,domain:record.domain,priority:record.priority,fileId:record.fileId,stableFileId:record.stableFileId,keywords:[...record.keywords]};
  if(envelope.type==="master.plan")return master.plan(payload.goal||{},payload.options||{});
  if(envelope.type==="master.run")return master.run(payload.goal||{},payload.options||{});
  if(envelope.type==="master.message"){if(typeof master.receiveMessage==="function")return master.receiveMessage(payload,{from:envelope.from,fromFileId:envelope.fromFileId,fromStableFileId:envelope.fromStableFileId,traceId:envelope.traceId});return {ok:true,status:"received",masterId:record.id,domain:record.domain};}
  if(envelope.type==="master.broadcast"){if(typeof master.receiveMessage==="function")await master.receiveMessage(payload,{from:envelope.from,traceId:envelope.traceId});return {received:true,masterId:record.id};}
  return {ok:false,code:"UNSUPPORTED_MASTER_MESSAGE"};
 }
 _normalizeText(goal){const value=typeof goal==="string"?goal:[goal?.text,goal?.intent,goal?.description,goal?.domain].filter(x=>typeof x==="string").join(" ");
  return Array.from(value.normalize("NFD")).filter(c=>{const n=c.codePointAt(0);return n<768||n>879;}).join("").toLocaleLowerCase();}
 resolveAll(goal,{maxMasters=this.maxParallelMasters}={}){
  if(!Number.isSafeInteger(maxMasters)||maxMasters<1)throw new RangeError("maxMasters must be positive");
  const boundedMaxMasters=Math.min(maxMasters,this.maxParallelMasters);
  const text=this._normalizeText(goal),matches=[];
  for(const record of this.masters.values()){if(record.role!=="specialist")continue;let best=null;
   for(const keyword of record.keywords){const normalized=this._normalizeText(keyword);if(normalized&&text.includes(normalized)&&(!best||normalized.length>best.length))best=normalized;}
   if(best)matches.push({record,score:best.length});}
  matches.sort((a,b)=>b.score-a.score||b.record.priority-a.record.priority||a.record.id.localeCompare(b.record.id));
  if(!matches.length){const p=this.masters.get(this.primaryId);return [{id:p.id,role:p.role,tier:p.tier,parentId:p.parentId,domain:p.domain,priority:p.priority,matchedKeyword:null,fileId:p.fileId}];}
  return matches.slice(0,boundedMaxMasters).map(({record,score})=>({id:record.id,role:record.role,tier:record.tier,parentId:record.parentId,domain:record.domain,priority:record.priority,matchedKeyword:record.keywords.find(k=>text.includes(this._normalizeText(k)))||null,specificity:score,fileId:record.fileId}));
 }
 resolve(goal){return this.resolveAll(goal,{maxMasters:1})[0];}
 promoteMaster(masterId,{expectedPrimaryId=this.primaryId,reason="manual-failover"}={}){
  if(typeof masterId!=="string"||!masterId.trim())throw new TypeError("masterId is required");
  if(typeof reason!=="string"||!reason.trim())throw new TypeError("promotion reason is required");
  if(expectedPrimaryId!==this.primaryId)return {ok:false,status:"conflict",code:"PRIMARY_CHANGED",expectedPrimaryId,actualPrimaryId:this.primaryId};
  const candidate=this.masters.get(masterId);
  if(!candidate)return {ok:false,status:"rejected",code:"UNKNOWN_MASTER",masterId};
  if(candidate.role==="primary")return {ok:true,status:"already_primary",primaryId:this.primaryId};
  if(typeof this.messageBus.unregister!=="function")return {ok:false,status:"unavailable",code:"MASTER_PROMOTION_REQUIRES_UNREGISTER"};
  const previousPrimaryId=this.primaryId;
  const previous=[...this.masters.values()];
  for(const record of previous)this.messageBus.unregister?.("om-master:"+record.id);
  this.masters.clear();
  this.primaryId=masterId;
  this.primary=candidate.master;
  this.register(candidate.master,{id:candidate.id,role:"primary",priority:candidate.priority,keywords:candidate.keywords,domain:"global",fileId:candidate.fileId});
  for(const record of previous){
   if(record.id===masterId)continue;
   this.register(record.master,{id:record.id,role:"specialist",priority:record.priority,keywords:record.keywords,
    domain:record.domain,fileId:record.fileId});
  }
  return {ok:true,status:"promoted",previousPrimaryId,primaryId:masterId,reason,masters:this.listMasters()};
 }
 async promoteBestAvailable({isHealthy,exclude=[],reason="primary-health-failover"}={}){
  if(typeof isHealthy!=="function")throw new TypeError("isHealthy must be a host-supplied function");
  if(!Array.isArray(exclude)||!exclude.every(id=>typeof id==="string"))throw new TypeError("exclude must be an array of Master IDs");
  const candidates=[...this.masters.values()].filter(record=>record.role==="specialist"&&!exclude.includes(record.id))
   .sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
  for(const candidate of candidates){
   let healthy=false;
   try{healthy=await isHealthy({id:candidate.id,domain:candidate.domain,master:candidate.master})===true;}catch{healthy=false;}
   if(healthy)return this.promoteMaster(candidate.id,{expectedPrimaryId:this.primaryId,reason});
  }
  return {ok:false,status:"unavailable",code:"NO_HEALTHY_MASTER_CANDIDATE",checked:candidates.map(item=>item.id)};
 }
 getStatus(){
  const masters=this.listMasters();
  return {ok:true,status:this.messageBus.closed?"degraded":"registered",primaryId:this.primaryId,
   totalMasters:masters.length,primaryCount:masters.filter(item=>item.role==="primary").length,
   secondaryCount:masters.filter(item=>item.role==="specialist").length,
   maxParallelMasters:this.maxParallelMasters,messageBus:this.messageBus.getStatus?.()||{status:"unknown"},
   masters};
 }
 listMasters(){return [...this.masters.values()].map(({id,role,tier,parentId,priority,keywords,domain,fileId,stableFileId,master})=>({id,role,tier,parentId,priority,keywords:[...keywords],domain,fileId,stableFileId,coreId:master.core?.id||null}));}
 async sendMessage(masterId,{fromMasterId=this.primaryId,type="master.message",payload={},timeoutMs=this.messageTimeoutMs}={}){
  if(!this.masters.has(masterId))return {ok:false,status:"rejected",code:"UNKNOWN_MASTER"};if(!this.masters.has(fromMasterId))return {ok:false,status:"rejected",code:"UNKNOWN_SENDER_MASTER"};
  return this.messageBus.request({from:"om-master:"+fromMasterId,to:"om-master:"+masterId,type,payload,timeoutMs});}
 broadcast({fromMasterId=this.primaryId,payload={},type="master.broadcast"}={}){if(!this.masters.has(fromMasterId))return {ok:false,status:"rejected",code:"UNKNOWN_SENDER_MASTER",recipients:[]};
  return this.messageBus.publish({from:"om-master:"+fromMasterId,type,payload,to:"all"});}
 _planMessageOptions(options={}){const result={};for(const key of ["principal","requestId","metadata"])if(options[key]!==undefined)result[key]=options[key];return result;}
 aggregateResults(proposals=[]){
  if(!Array.isArray(proposals))throw new TypeError("proposals must be an array");
  const nodesById=new Map(),conflicts=[],unresolvedDependencies=[],summaries=[],domains=new Set(),sourceMasters=new Set();
  const signature=node=>JSON.stringify({capability:node.capability||null,agentKey:node.agentKey||null,
   action:node.action||null,dependsOn:[...(node.dependsOn||[])].sort()});
  for(const proposal of proposals){
   if(!proposal||typeof proposal!=="object")continue;
   if(proposal.masterId)sourceMasters.add(proposal.masterId);if(proposal.domain)domains.add(proposal.domain);
   if(typeof proposal.summary==="string"&&proposal.summary.trim())summaries.push({masterId:proposal.masterId||null,domain:proposal.domain||null,text:proposal.summary});
   const plan=proposal.plan;if(!Array.isArray(plan?.nodes))continue;
   plan.nodes.forEach((raw,index)=>{
    if(!raw||typeof raw!=="object"||Array.isArray(raw))return;
    const id=typeof raw.id==="string"&&raw.id.trim()?raw.id.trim():(proposal.masterId||"master")+":node-"+index;
    const node={...raw,id,sourceMaster:proposal.masterId||null,sourceDomain:proposal.domain||null};
    const existing=nodesById.get(id);
    if(!existing){nodesById.set(id,{node,signature:signature(node),sources:[proposal.masterId||null]});return;}
    if(existing.signature!==signature(node))conflicts.push({nodeId:id,reason:"DUPLICATE_NODE_ID_WITH_DIFFERENT_CONTRACT",sources:[...existing.sources,proposal.masterId||null],variants:[existing.node,node]});
    else existing.sources.push(proposal.masterId||null);
   });
  }
  const nodes=[...nodesById.values()].map(item=>({...item.node,sourceMasters:[...new Set(item.sources.filter(Boolean))]}));
  const known=new Set(nodes.map(node=>node.id));
  for(const node of nodes)for(const dependency of Array.isArray(node.dependsOn)?node.dependsOn:[]){
   if(typeof dependency==="string"&&!known.has(dependency))unresolvedDependencies.push({nodeId:node.id,dependency});
  }
  return {status:conflicts.length?"conflicted":unresolvedDependencies.length?"needs_review":"merged",
   proposalCount:proposals.length,sourceMasters:[...sourceMasters].sort(),domains:[...domains].sort(),summaries,
   nodes,conflicts,unresolvedDependencies,requiresPrimaryReview:true,executable:false};
 }
 aggregateMasterResults(outcomes=[]){
  if(!Array.isArray(outcomes))throw new TypeError("outcomes must be an array");
  const successful=outcomes.filter(item=>item?.status==="fulfilled"&&item?.result?.ok!==false);
  const failed=outcomes.filter(item=>!successful.includes(item));
  const sourceMasters=new Set(),domains=new Set(),summaries=[],contributions=[],artifactsById=new Map(),artifactConflicts=[];
  for(const item of outcomes){
   if(!item||typeof item!=="object")continue;
   if(typeof item.masterId==="string")sourceMasters.add(item.masterId);
   if(typeof item.domain==="string")domains.add(item.domain);
   const result=item.result&&typeof item.result==="object"?item.result:null;
   const output=result?.output??result?.result??null;
   const summary=[result?.summary,result?.answer,result?.message,result?.output?.summary,result?.output?.text]
    .find(value=>typeof value==="string"&&value.trim())||null;
   const taskId=String(item.taskId??item.id??contributions.length);
   contributions.push({taskId,masterId:item.masterId||null,domain:item.domain||null,status:item.status||"unknown",
    summary,error:item.error||null,result:item.result??null});
   if(summary)summaries.push({taskId,masterId:item.masterId||null,domain:item.domain||null,text:summary});
   const supplied=Array.isArray(result?.artifacts)?result.artifacts:Array.isArray(output?.artifacts)?output.artifacts:[];
   for(const artifact of supplied){
    if(!artifact||typeof artifact!=="object"||Array.isArray(artifact))continue;
    const artifactId=artifact.id||artifact.artifactId;
    if(typeof artifactId!=="string"||!artifactId.trim())continue;
    const fingerprint=JSON.stringify(artifact);
    const existing=artifactsById.get(artifactId);
    if(!existing){artifactsById.set(artifactId,{artifactId,artifact,fingerprint,sources:[item.masterId||null]});continue;}
    if(existing.fingerprint!==fingerprint)artifactConflicts.push({artifactId,sources:[...existing.sources,item.masterId||null],
     reason:"SAME_ARTIFACT_ID_DIFFERENT_CONTENT",variants:[existing.artifact,artifact]});
    else existing.sources.push(item.masterId||null);
   }
  }
  const mergedArtifacts=[...artifactsById.values()].map(({artifactId,artifact,sources})=>({
   artifactId,artifact,sourceMasters:[...new Set(sources.filter(Boolean))]
  }));
  const status=outcomes.length===0?"empty":failed.length===0?"completed":successful.length>0?"partial":"failed";
  return {schemaVersion:1,status,coordinator:this.primaryId,total:outcomes.length,successful:successful.length,failed:failed.length,
   sourceMasters:[...sourceMasters].sort(),domains:[...domains].sort(),summaries,contributions,artifacts:mergedArtifacts,
   conflicts:artifactConflicts,requiresPrimaryReview:true,executable:false};
 }
 async planTogether(goal={},options={}){
  const requestedMaxMasters=options.maxMasters??this.maxParallelMasters;
  if(!Number.isSafeInteger(requestedMaxMasters)||requestedMaxMasters<1)throw new RangeError("maxMasters must be positive");
  const effectiveMaxMasters=Math.min(requestedMaxMasters,this.maxParallelMasters);
  const routes=this.resolveAll(goal,{maxMasters:effectiveMaxMasters});
  if(routes.length===1&&routes[0].role==="primary"){const result=await this.primary.plan(goal,this._planMessageOptions(options));
   return {ok:result?.ok!==false,status:result?.ok===false?"failed":"completed",mode:"primary-only",coordinator:this.primaryId,results:[{masterId:this.primaryId,domain:"global",status:"fulfilled",result}]};}
  const results=await Promise.all(routes.map(async route=>{
   const scopedGoal=typeof goal==="string"?{text:goal,domain:route.domain,delegatedBy:this.primaryId}:{...goal,domain:route.domain,delegatedBy:this.primaryId};
   const message=await this.messageBus.request({from:"om-master:"+this.primaryId,to:"om-master:"+route.id,type:"master.plan",payload:{goal:scopedGoal,options:this._planMessageOptions(options)},timeoutMs:options.messageTimeoutMs??this.messageTimeoutMs});
   if(!message.ok)return {masterId:route.id,domain:route.domain,matchedKeyword:route.matchedKeyword,status:"rejected",error:{code:message.code,status:message.status}};
   return {masterId:route.id,domain:route.domain,matchedKeyword:route.matchedKeyword,status:"fulfilled",result:message.payload};}));
  const successfulProposals=results.filter(x=>x.status==="fulfilled"&&x.result?.ok!==false);
  const success=successfulProposals.length;
  let reconciliation=null;
  if(success>0&&options.reconcile!==false){
   const proposals=successfulProposals.map(({masterId,domain,matchedKeyword,result})=>({
    masterId,domain,matchedKeyword,intent:result?.intent||null,summary:result?.summary||null,plan:result?.plan||null
   }));
   const aggregation=this.aggregateResults(proposals);
   const reconciliationGoal=typeof goal==="string"
    ?{text:goal,collaboration:{coordinator:this.primaryId,proposals,aggregation}}
    :{...goal,collaboration:{coordinator:this.primaryId,proposals,aggregation}};
   try{
    const result=await this.primary.plan(reconciliationGoal,this._planMessageOptions(options));
    reconciliation={status:result?.ok===false?"failed":"completed",masterId:this.primaryId,result};
   }catch(error){
    reconciliation={status:"failed",masterId:this.primaryId,error:error instanceof Error?error.message:String(error)};
   }
  }
  const reconciliationFailed=reconciliation?.status==="failed";
  const complete=success===results.length&&!reconciliationFailed;
  return {ok:success>0,status:complete?"completed":success>0?"partial":"failed",mode:"parallel-domain-planning",coordinator:this.primaryId,maxParallelMasters:this.maxParallelMasters,requestedMaxMasters,effectiveMaxMasters,aggregation:success>0?this.aggregateResults(successfulProposals.map(({masterId,domain,matchedKeyword,result})=>({masterId,domain,matchedKeyword,intent:result?.intent||null,summary:result?.summary||null,plan:result?.plan||null}))):null,masterResultAggregation:this.aggregateMasterResults(results),reconciliation,results};
 }
 async runIndependent(tasks,{maxConcurrency=this.maxParallelMasters,timeoutMs=this.messageTimeoutMs}={}){
  if(!Array.isArray(tasks)||tasks.length===0)throw new TypeError("tasks must be a non-empty array");if(tasks.length>32)throw new RangeError("runIndependent accepts at most 32 tasks");
  if(!Number.isSafeInteger(maxConcurrency)||maxConcurrency<1)throw new RangeError("maxConcurrency must be positive");
  const requestedMaxConcurrency=maxConcurrency,effectiveMaxConcurrency=Math.min(maxConcurrency,this.maxParallelMasters);
  const outcomes=new Array(tasks.length);let cursor=0;
  const worker=async()=>{while(true){const i=cursor++;if(i>=tasks.length)return;const task=tasks[i];
   if(!task||typeof task!=="object"||!Object.prototype.hasOwnProperty.call(task,"goal")){outcomes[i]={taskId:task?.id??String(i),status:"rejected",error:{code:"INVALID_TASK"}};continue;}
   const route=task.masterId?(this.masters.has(task.masterId)?{id:task.masterId,domain:this.masters.get(task.masterId).domain}:null):this.resolve(task.goal);
   if(!route){outcomes[i]={taskId:task.id??String(i),status:"rejected",error:{code:"UNKNOWN_MASTER"}};continue;}
   const opts=task.options||{},safe={};for(const key of ["principal","input","context","requestId","planApproval","runId","taskId","stopOnError","retryDelayMs","evaluation","artifactRefs"])if(opts[key]!==undefined)safe[key]=opts[key];
   try{let result;if(route.id===this.primaryId)result=await this.primary.run(task.goal,safe);else{
    const message=await this.messageBus.request({from:"om-master:"+this.primaryId,to:"om-master:"+route.id,type:"master.run",payload:{goal:task.goal,options:safe},timeoutMs:task.timeoutMs??timeoutMs});
    if(!message.ok){outcomes[i]={taskId:task.id??String(i),masterId:route.id,domain:route.domain,status:"rejected",error:{code:message.code,status:message.status}};continue;}result=message.payload;}
    outcomes[i]={taskId:task.id??String(i),masterId:route.id,domain:route.domain,status:result?.ok===false?"failed":"fulfilled",result};
   }catch(error){outcomes[i]={taskId:task.id??String(i),masterId:route.id,domain:route.domain,status:"rejected",error:{code:"MASTER_EXECUTION_FAILED",message:error instanceof Error?error.message:String(error)}};}
  }};
  await Promise.all(Array.from({length:Math.min(effectiveMaxConcurrency,tasks.length)},worker));
  const completed=outcomes.filter(x=>x?.status==="fulfilled").length,failed=outcomes.length-completed;
  return {ok:failed===0,status:failed===0?"completed":completed>0?"partial":"failed",mode:"independent-master-execution",maxConcurrency:effectiveMaxConcurrency,requestedMaxConcurrency,aggregation:this.aggregateMasterResults(outcomes),results:outcomes};}
 async _delegate(method,goal,options){const route=this.resolve(goal);let result=await this.masters.get(route.id).master[method](goal,options),fallback=false;
  if(route.role==="specialist"&&result?.ok===false&&result.code==="NO_AVAILABLE_AGENT_CAPABILITIES"){result=await this.primary[method](goal,options);fallback=true;}
  return {...result,masterRoute:{...route,fallback}};}
 async plan(goal={},options={}){
  const routes=this.resolveAll(goal,{maxMasters:options.maxMasters??this.maxParallelMasters});
  if(routes.length>1)return this.planTogether(goal,options);
  return this._delegate("plan",goal,options);
 }
 async run(goal={},options={}){
  if(Array.isArray(options.tasks)){
   return this.runIndependent(options.tasks,{
    ...(options.maxConcurrency!==undefined?{maxConcurrency:options.maxConcurrency}:{}),
    ...(options.timeoutMs!==undefined?{timeoutMs:options.timeoutMs}:{})
   });
  }
  const routes=this.resolveAll(goal,{maxMasters:options.maxMasters??this.maxParallelMasters});
  const specialists=routes.filter(route=>route.role==="specialist");
  if(specialists.length>1){
   return {ok:false,status:"decomposition_required",code:"MULTI_DOMAIN_TASKS_REQUIRED",
    coordinator:this.primaryId,routes,
    message:"This request matches multiple domains. Create and approve one task per domain, then pass those tasks to runIndependent() or run({tasks})."};
  }
  return this._delegate("run",goal,options);
 }
}
export default AgentPipelineOrchestrator;
