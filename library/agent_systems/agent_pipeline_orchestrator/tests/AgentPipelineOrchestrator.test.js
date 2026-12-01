import test from "node:test";
import assert from "node:assert/strict";
import {AgentPipelineOrchestrator,OpenMindMaster,OpenMindMasterCouncil} from "../index.js";
import {createOpenMindMaster} from "../../registry.js";
import {GenerativePlanCreator} from "../../task_playbook_planner/index.js";
import {AgentRegistry,componentLoadReport} from "../../registry.js";
import {openMindCore,OpenMindCore} from "../../../core_systems/component_registry.js";
import {IdentityMessageBus,FederatedHttpTransportHub} from "../../../core_systems/identity_message_bus.js";
function registry(){
 const agents={a:async payload=>({answer:"A:"+payload.query,source:"a"})};
 return {detectIntent:text=>text.includes("go")?{intent:"task-a",agentKey:"a"}:null,
  dispatch:async(intent,payload,{agentKey}={})=>agents[agentKey||"a"]?agents[agentKey||"a"](payload):Promise.reject(Error("unsupported"))};
}
test("dispatches through detected registry and normalizes output",async()=>{
 const result=await new AgentPipelineOrchestrator({registry:registry()}).dispatch("go",{query:"hello"});
 assert.equal(result.ok,true);assert.equal(result.result.answer,"A:hello");
});
test("normalizes Vietnamese before a second intent-routing attempt",async()=>{
 const r={detectIntent:text=>text.includes("tim kiem")?{intent:"lookup",agentKey:"a"}:null,dispatch:async()=>({answer:"ok"})};
 assert.equal((await new AgentPipelineOrchestrator({registry:r}).dispatch("tìm kiếm dữ liệu")).ok,true);
});
test("returns explicit no-route result rather than inventing an agent",async()=>{
 const result=await new AgentPipelineOrchestrator({registry:registry()}).dispatch("unknown");assert.equal(result.ok,false);assert.equal(result.route,null);
});
test("runs sequential stages and passes named outputs to following stages",async()=>{
 const calls=[];const r={detectIntent:()=>null,dispatch:async(intent,payload)=>{calls.push([intent,payload.first?.answer]);return {answer:intent};}};
 const result=await new AgentPipelineOrchestrator({registry:r}).runPipeline([{intent:"one",outputKey:"first"},{intent:"two"}],{}, {mode:"sequential"});
 assert.equal(result.ok,true);assert.equal(calls[1][1],"one");
});
test("runs independent stages in parallel and isolates errors",async()=>{
 const r={detectIntent:()=>null,dispatch:async(intent)=>{if(intent==="bad")throw Error("failure");return {answer:intent};}};
 const result=await new AgentPipelineOrchestrator({registry:r}).runPipeline([{intent:"good"},{intent:"bad"}],{}, {mode:"parallel"});
 assert.equal(result.results[0].status,"fulfilled");assert.equal(result.results[1].status,"rejected");assert.equal(result.ok,false);
});
test("supports stop-on-error without losing pipeline shape",async()=>{
 const r={detectIntent:()=>null,dispatch:async(intent)=>{if(intent==="bad")throw Error("failure");return {answer:intent};}};
 const result=await new AgentPipelineOrchestrator({registry:r}).runPipeline([{intent:"bad"},{intent:"later"}],{}, {stopOnError:true});
 assert.deepEqual(result.results.map(x=>x.status),["rejected","skipped"]);
});

test("loads agent capabilities from the catalog index without a code-side agent list",()=>{
 assert.equal(componentLoadReport.source,"catalog-index");
 assert.equal(componentLoadReport.errors.length,0);
 assert.equal(componentLoadReport.agentErrors.length,0);
 assert.ok(AgentRegistry.getAllAgentKeys().length>0);
 assert.equal(AgentRegistry.listAgentIdentities().length,AgentRegistry.getAllAgentKeys().length);
 assert.ok(AgentRegistry.listAgentIdentities().every(item=>item.id==="agent:"+item.key));
 assert.ok(AgentRegistry.listCapabilities().some(item=>item.capability==="answer-extractive-grounded-qa"));
});

test("OpenMind Master generates, validates, approves and dispatches through the shared core",async()=>{
 const calls=[];
 const registry={
  listCapabilities:()=>[{capability:"search-local-notes",agentKey:"knowledge-agent",agentName:"Knowledge Agent"}],
  dispatch:async(capability,payload,{agentKey,coreContext}={})=>{
   calls.push({capability,payload,agentKey,coreContext});
   return {answer:"Found: "+payload.query,source:agentKey};
  }
 };
 const planCreator=new GenerativePlanCreator({
  generate:async()=>({
   intent:"research-topic",
   summary:"Search the local notes.",
   rationale:"A single retrieval stage is enough.",
   nodes:[{id:"retrieve",capability:"search-local-notes",agentKey:"knowledge-agent",dependsOn:[],requiresApproval:false}]
  })
 });
 const master=new OpenMindMaster({
  registry,
  core:openMindCore,
  planCreator,
  verifyPlanApproval:async({approval})=>approval==="reviewed-plan",
  resolveCapabilityPolicy:async()=>({effect:"read"}),
  authorizeCapability:async()=>true
 });
 const result=await master.run(
  {intent:"research-topic",text:"Find the relevant note"},
  {principal:{id:"test-user"},input:{query:"OpenMind"},planApproval:"reviewed-plan"}
 );
 assert.equal(result.ok,true);
 assert.equal(result.status,"completed");
 assert.equal(result.master.id,"openmind-master");
 assert.equal(result.master.executor,"host-agent");
 assert.equal(calls.length,1);
 assert.equal(calls[0].capability,"search-local-notes");
 assert.equal(calls[0].agentKey,"knowledge-agent");
 assert.equal(calls[0].coreContext.core,openMindCore);
 assert.equal(calls[0].payload.coreContext,calls[0].coreContext);
 assert.equal(calls[0].payload.query,"OpenMind");
});

test("OpenMind Master never executes a generated plan without trusted plan approval",async()=>{
 let calls=0;
 const registry={
  listCapabilities:()=>[{capability:"search-local-notes",agentKey:"knowledge-agent"}],
  dispatch:async()=>{calls+=1;return "unexpected";}
 };
 const master=new OpenMindMaster({
  registry,
  planCreator:new GenerativePlanCreator({generate:async()=>({
   intent:"research-topic",
   nodes:[{id:"retrieve",capability:"search-local-notes",agentKey:"knowledge-agent",dependsOn:[],requiresApproval:false}]
  })}),
  resolveCapabilityPolicy:async()=>({effect:"read"}),
  authorizeCapability:async()=>true
 });
 const result=await master.run(
  {intent:"research-topic",text:"Find notes"},
  {principal:{id:"test-user"},input:{},planApproval:"unverified"}
 );
 assert.equal(result.status,"approval_required");
 assert.equal(result.code,"GENERATED_PLAN_REVIEW_REQUIRED");
 assert.equal(calls,0);
});

test("factory wires indexed agents, provider-backed planning and text generation through shared Core", async () => {
 const core=new OpenMindCore();
 const calls=[];
 const master=await createOpenMindMaster({
  core,
  model:"test-model",
  providers:[{
   id:"test-generator",
   operations:["generate-plan","generate-text"],
   capabilities:["text-generation"],
   models:["test-model"],
   invoke:async({request,operation})=>{
    calls.push(operation);
    if(operation==="generate-plan")return {
     intent:"research-topic",
     summary:"Use the indexed local knowledge agent.",
     nodes:[{
      id:"retrieve",
      capability:"answer-extractive-grounded-qa",
      agentKey:"local-knowledge",
      dependsOn:[],
      requiresApproval:false
     }]
    };
    return "Generated text from the shared provider.";
   }
  }]
 });
 const generativeAI=core.getService("generativeAI");
 assert.ok(generativeAI);
 const generated=await generativeAI.generate({prompt:"Write a brief introduction."});
 assert.equal(generated.ok,true);
 assert.equal(generated.text,"Generated text from the shared provider.");
 const planned=await master.plan({intent:"research-topic",text:"Find relevant knowledge"});
 assert.equal(planned.ok,true);
 assert.equal(planned.status,"planned_not_started");
 assert.ok(planned.master.availableAgentCount>0);
 assert.ok(planned.master.availableCapabilityCount>0);
 assert.deepEqual(calls,["generate-text","generate-plan"]);
});

test("local HTTP model provider powers chat, generated plans and approved agent dispatch through Master", async () => {
 const core=new OpenMindCore();
 const dispatched=[];
 const modelCalls=[];
 const registry={
  listCapabilities:()=>[{capability:"search-local-notes",agentKey:"knowledge-agent",agentName:"Knowledge Agent"}],
  dispatch:async(capability,payload,{agentKey,coreContext}={})=>{
   dispatched.push({capability,payload,agentKey,coreContext});
   return {answer:"Retrieved note: "+payload.query,source:agentKey};
  }
 };
 const master=await createOpenMindMaster({
  core,
  registry,
  openAICompatible:{
   id:"local-model",baseURL:"http://127.0.0.1:11434/v1",model:"test-local-model",
   fetchImpl:async (_url,options)=>{
    const request=JSON.parse(options.body);
    modelCalls.push(request);
    const userText=request.messages.filter(message=>message.role==="user").at(-1)?.content || "";
    if(userText.includes("OUTPUT_SCHEMA_JSON")) {
     return {ok:true,status:200,json:async()=>({model:"test-local-model",choices:[{message:{content:JSON.stringify({
      intent:"research-topic",summary:"Search the indexed local knowledge capability.",
      rationale:"One read-only capability is enough.",
      nodes:[{id:"retrieve",capability:"search-local-notes",agentKey:"knowledge-agent",dependsOn:[],requiresApproval:false}]
     })},finish_reason:"stop"}]})};
    }
    return {ok:true,status:200,json:async()=>({model:"test-local-model",choices:[{message:{content:"OpenMind local AI is ready."},finish_reason:"stop"}]})};
   }
  },
  verifyPlanApproval:async({approval})=>approval==="approved",
  resolveCapabilityPolicy:async()=>({effect:"read"}),
  authorizeCapability:async()=>true
 });
 const conversation=core.getService("generativeConversation");
 assert.ok(conversation);
 const reply=await conversation.reply({sessionId:"integration",message:"Explain OpenMind briefly."});
 assert.equal(reply.ok,true);
 assert.equal(reply.message,"OpenMind local AI is ready.");
 const planned=await master.plan({intent:"research-topic",text:"Find a note"});
 assert.equal(planned.ok,true);
 assert.equal(planned.plan.nodes[0].agentKey,"knowledge-agent");
 const executed=await master.run(
  {intent:"research-topic",text:"Find a note"},
  {principal:{id:"integration-test"},input:{query:"OpenMind"},planApproval:"approved"}
 );
 assert.equal(executed.ok,true);
 assert.equal(executed.status,"completed");
 assert.equal(dispatched.length,1);
 assert.equal(dispatched[0].coreContext.core,core);
 assert.equal(modelCalls.length,3);
});


test("Master council routes to specialists and falls back to primary when scope is unavailable", async () => {
 const primary={id:"primary",plan:async()=>({ok:true,source:"primary"}),run:async()=>({ok:true,source:"primary-run"})};
 const knowledge={id:"knowledge-master",plan:async()=>({ok:false,code:"NO_AVAILABLE_AGENT_CAPABILITIES"}),run:async()=>({ok:true,source:"knowledge-run"})};
 const {OpenMindMasterCouncil}=await import("../index.js");
 const council=new OpenMindMasterCouncil({primary});
 council.register(knowledge,{id:"knowledge-master",role:"specialist",priority:10,keywords:["tìm kiếm","knowledge"]});
 const routed=await council.plan({text:"TÌM KIẾM tài liệu"});
 assert.equal(routed.source,"primary");
 assert.equal(routed.masterRoute.id,"knowledge-master");
 assert.equal(routed.masterRoute.fallback,true);
 const direct=await council.run({text:"knowledge retrieval"});
 assert.equal(direct.source,"knowledge-run");
 assert.equal(council.listMasters().length,2);
});

test("master network builds specialist Masters with child cores from catalog profiles", async () => {
 const core=new OpenMindCore();
 const registry={listCapabilities:()=>[{capability:"search-local-knowledge",agentKey:"knowledge",category:"knowledge_systems"}],dispatch:async()=>({ok:true})};
 const provider={id:"network-test-provider",operations:["generate-plan"],capabilities:["text-generation"],models:["network-model"],invoke:async()=>({
  intent:"research-topic",summary:"Search local knowledge.",
  nodes:[{id:"retrieve",capability:"search-local-knowledge",agentKey:"knowledge",dependsOn:[],requiresApproval:false}]
 })};
 const {createOpenMindMasterNetwork}=await import("../../registry.js");
 const network=await createOpenMindMasterNetwork({
  core,registry,model:"network-model",providers:[provider],
  masterProfiles:[
   {id:"primary-network",role:"primary",priority:0,keywords:[],capability_patterns:[]},
   {id:"knowledge-network",role:"specialist",priority:10,core_id:"knowledge-network-core",keywords:["knowledge","tìm kiếm"],capability_patterns:["search","knowledge"]}
  ]
 });
 assert.equal(network.listMasters().length,2);
 assert.equal(network.listMasters()[1].coreId,"knowledge-network-core");
 const plan=await network.plan({text:"tìm kiếm kiến thức"});
 assert.equal(plan.ok,true);
 assert.equal(plan.masterRoute.id,"knowledge-network");
 assert.equal(plan.master.core,"knowledge-network-core");
});


test("file identity registry loads the mapped files and identifies this test module", async () => {
 const {FileIdentityRegistry}=await import("../../../core_systems/file_identity_registry.js");
 const identities=new FileIdentityRegistry(),summary=await identities.load();
 assert.equal(summary.loaded,true);assert.ok(summary.fileCount>=1033);
 assert.equal(summary.submoduleCount,64);
 assert.equal(summary.submoduleTreesMapped,64);
 assert.equal(summary.submoduleInternalFilesCatalogued,136164);
 assert.equal(summary.submoduleContentReviewed,0);
 const self=identities.identifySelf(import.meta.url);
 assert.equal(self.file_id,"om-file:library/agent_systems/agent_pipeline_orchestrator/tests/AgentPipelineOrchestrator.test.js");
 assert.equal(identities.get(self.file_id).path,self.path);
 assert.ok(identities.list({entityClass:"Core"}).some(x=>x.file_id==="om-file:library/core_systems/file_identity_registry.js"));
});

test("identity message bus routes typed messages between registered file identities", async () => {
 const {FileIdentityRegistry}=await import("../../../core_systems/file_identity_registry.js");
 const {IdentityMessageBus}=await import("../../../core_systems/identity_message_bus.js");
 const identities=new FileIdentityRegistry();await identities.load();
 const fileId=identities.identifySelf(import.meta.url).file_id,bus=new IdentityMessageBus({identityRegistry:identities,timeoutMs:100});
 bus.register({id:"test:sender",fileId,role:"sender",allowedTypes:["test.request"],handler:async()=>null});
 bus.register({id:"test:receiver",fileId,role:"receiver",allowedTypes:["test.request"],handler:async envelope=>({received:envelope.payload.value,from:envelope.from})});
 const reply=await bus.request({from:"test:sender",to:"test:receiver",type:"test.request",payload:{value:42}});
 assert.equal(reply.ok,true);assert.deepEqual(reply.payload,{received:42,from:"test:sender"});
 const denied=await bus.request({from:"missing",to:"test:receiver",type:"test.request"});assert.equal(denied.code,"UNKNOWN_MESSAGE_SENDER");
 const oversized=await bus.request({from:"test:sender",to:"test:receiver",type:"test.request",payload:{value:"x".repeat(300000)}});
 assert.equal(oversized.code,"MESSAGE_PAYLOAD_TOO_LARGE");bus.close();
});

test("identity runtime resolves file and participant IDs, queries host permissions and gates task delivery", async () => {
 const {OpenMindIdentityRuntime}=await import("../../../core_systems/identity_runtime.js");
 const files=new Map([
  ["om-file:library/core_systems/file_identity_registry.js",{
   file_id:"om-file:library/core_systems/file_identity_registry.js",stable_id:"OM-FILE-000001",path:"library/core_systems/file_identity_registry.js"
  }],
  ["om-file:library/agent_systems/local_knowledge_agent/index.js",{
   file_id:"om-file:library/agent_systems/local_knowledge_agent/index.js",stable_id:"OM-FILE-000002",path:"library/agent_systems/local_knowledge_agent/index.js"
  }]
 ]);
 const identities={
  loaded:true,
  get(reference){return files.get(reference)||[...files.values()].find(item=>item.stable_id===reference)||null;},
  getMetadata(reference){const item=this.get(reference);return item?{fileId:item.file_id,stableId:item.stable_id,path:item.path,domain:"test",role:"test-module"}:null;},
  getRelationships(reference){const item=this.get(reference);return item?{fileId:item.file_id,relations:["test:related"]}:null;},
  getSubmodule(){return null;},
  getSummary(){return{loaded:true,fileCount:files.size};}
 };
 const bus=new IdentityMessageBus({identityRegistry:identities,timeoutMs:100});
 bus.register({id:"agent:sender",fileId:"om-file:library/agent_systems/local_knowledge_agent/index.js",role:"specialist-agent",allowedTypes:[],handler:async()=>({ok:true})});
 const runtime=new OpenMindIdentityRuntime({
  identityRegistry:identities,messageBus:bus,
  authorize:async({principal,action})=>{
   if(action==="identity.task.send")return principal.id==="operator";
   if(action==="identity.task.receive")return principal.type==="runtime_participant"&&principal.id==="agent:sender";
   if(action==="identity.read")return principal.id==="operator";
   return false;
  },
  resolvePermissions:async({principal,resource})=>({subject:principal.id,resourceId:resource.id,grants:["identity.read","identity.task.send"]})
 });
 const file=runtime.identify("OM-FILE-000001");
 assert.equal(file.ok,true);assert.equal(file.kind,"file");
 assert.equal(file.identity.path,"library/core_systems/file_identity_registry.js");
 assert.deepEqual(file.relationships.relations,["test:related"]);
 const received=[];
 runtime.registerTaskHandler({
  id:"module:worker",fileId:"om-file:library/core_systems/file_identity_registry.js",
  role:"runtime-module",allowedTypes:["identity.task"],
  handler:async envelope=>{received.push({taskId:envelope.taskId,task:envelope.task,from:envelope.from});return{accepted:true,taskId:envelope.taskId};}
 });
 const participant=runtime.identify("module:worker");
 assert.equal(participant.ok,true);assert.equal(participant.kind,"runtime_participant");
 assert.equal(participant.identity.stableFileId,"OM-FILE-000001");
 const permissions=await runtime.getPermissions({principal:{type:"user",id:"operator"},reference:"module:worker"});
 assert.equal(permissions.ok,true);assert.deepEqual(permissions.permissions.grants,["identity.read","identity.task.send"]);
 const allowed=await runtime.checkPermission({principal:{type:"user",id:"operator"},action:"identity.read",reference:"module:worker"});
 assert.equal(allowed.allowed,true);
 const denied=await runtime.checkPermission({principal:{type:"user",id:"stranger"},action:"identity.read",reference:"module:worker"});
 assert.equal(denied.allowed,false);
 const reply=await runtime.sendTask({
  principal:{type:"user",id:"operator"},from:"agent:sender",to:"module:worker",
  taskId:"task-001",task:{operation:"retrieve",query:"OpenMind"},type:"identity.task"
 });
 assert.equal(reply.ok,true);assert.equal(reply.payload.accepted,true);
 assert.deepEqual(received,[{taskId:"task-001",task:{operation:"retrieve",query:"OpenMind"},from:"agent:sender"}]);
 const deniedSend=await runtime.sendTask({
  principal:{type:"user",id:"stranger"},from:"agent:sender",to:"module:worker",
  taskId:"task-002",task:{operation:"retrieve"},type:"identity.task"
 });
 assert.equal(deniedSend.code,"IDENTITY_TASK_PERMISSION_DENIED");
 bus.close();
});

test("Master Council plans across secondary domains and runs tasks independently", async () => {
 const primaryPlans=[];
 const primary={id:"primary",plan:async goal=>{primaryPlans.push(goal);return{ok:true,source:"primary-reconciliation"};},run:async()=>({ok:true,source:"primary"})};
 const makeMaster=id=>({id,plan:async goal=>({ok:true,domain:goal.domain,master:id}),run:async(goal,options)=>({ok:true,master:id,approval:options.planApproval||null})});
 const {OpenMindMasterCouncil}=await import("../index.js");
 const council=new OpenMindMasterCouncil({primary,maxParallelMasters:3});
 council.register(makeMaster("knowledge-master"),{id:"knowledge-master",role:"secondary",domain:"knowledge",priority:60,keywords:["tìm kiếm","knowledge"]});
 council.register(makeMaster("quality-master"),{id:"quality-master",role:"secondary",domain:"quality",priority:40,keywords:["kiểm tra","quality"]});
 council.register(makeMaster("language-master"),{id:"language-master",role:"secondary",domain:"language",priority:30,keywords:["viết","language"]});
 const routes=council.resolveAll({text:"tìm kiếm và kiểm tra chất lượng, sau đó viết báo cáo"});
 assert.deepEqual(routes.map(x=>x.id),["knowledge-master","quality-master","language-master"]);
 const planned=await council.plan({text:"tìm kiếm và kiểm tra chất lượng, sau đó viết báo cáo"});
 assert.equal(planned.mode,"parallel-domain-planning");assert.equal(planned.status,"completed");assert.equal(planned.results.length,3);
 assert.equal(planned.reconciliation.status,"completed");assert.equal(planned.reconciliation.result.source,"primary-reconciliation");
 assert.equal(primaryPlans.length,1);assert.equal(primaryPlans[0].collaboration.proposals.length,3);
 const executed=await council.runIndependent([
  {id:"knowledge-task",masterId:"knowledge-master",goal:{text:"search"},options:{planApproval:"approved-1"}},
  {id:"quality-task",masterId:"quality-master",goal:{text:"review"},options:{planApproval:"approved-2"}}
 ]);
 assert.equal(executed.status,"completed");assert.deepEqual(executed.results.map(x=>x.result.approval),["approved-1","approved-2"]);
 assert.equal(council.listMasters().filter(x=>x.tier==="secondary").length,3);council.messageBus.close();
});

test("Master Council refuses ambiguous multi-domain execution and accepts explicit task fan-out", async () => {
 const started=[];
 const primary={id:"primary",plan:async()=>({ok:true}),run:async()=>({ok:true,master:"primary"})};
 const makeMaster=id=>({
  id,plan:async()=>({ok:true,master:id}),
  run:async(goal,options)=>{started.push({id,goal,options});return{ok:true,master:id,approval:options.planApproval||null};}
 });
 const council=new OpenMindMasterCouncil({primary,maxParallelMasters:2});
 council.register(makeMaster("knowledge-master"),{id:"knowledge-master",role:"specialist",domain:"knowledge",keywords:["search"]});
 council.register(makeMaster("quality-master"),{id:"quality-master",role:"specialist",domain:"quality",keywords:["quality"]});
 const ambiguous=await council.run({text:"search and quality"});
 assert.equal(ambiguous.status,"decomposition_required");
 assert.equal(ambiguous.code,"MULTI_DOMAIN_TASKS_REQUIRED");
 assert.equal(started.length,0);
 const executed=await council.run({},{
  tasks:[
   {id:"knowledge-task",masterId:"knowledge-master",goal:{text:"search"},options:{planApproval:"approved-k"}},
   {id:"quality-task",masterId:"quality-master",goal:{text:"quality"},options:{planApproval:"approved-q"}}
  ],
  maxConcurrency:2
 });
 assert.equal(executed.status,"completed");
 assert.equal(started.length,2);
 assert.deepEqual(started.map(item=>item.options.planApproval),["approved-k","approved-q"]);
 council.messageBus.close();
});

test("Master Council caps requested fan-out and exposes explicit primary-secondary ownership", async () => {
 let active=0,peak=0;
 const delay=()=>new Promise(resolve=>setTimeout(resolve,5));
 const makeMaster=id=>({
  id,
  async plan(){active+=1;peak=Math.max(peak,active);await delay();active-=1;return{ok:true,master:id};},
  async run(){active+=1;peak=Math.max(peak,active);await delay();active-=1;return{ok:true,master:id};}
 });
 const primary=makeMaster("primary");
 const {OpenMindMasterCouncil}=await import("../index.js");
 const council=new OpenMindMasterCouncil({primary,maxParallelMasters:2});
 for(const id of ["knowledge-master","quality-master","language-master"]){
  council.register(makeMaster(id),{id,role:"secondary",domain:id,priority:10,keywords:["shared"]});
 }
 const plan=await council.planTogether({text:"shared"},{maxMasters:99});
 assert.equal(plan.results.length,2);
 assert.equal(plan.effectiveMaxMasters,2);
 assert.ok(peak<=2);
 active=0;peak=0;
 const executed=await council.runIndependent([
  {masterId:"knowledge-master",goal:{text:"one"}},
  {masterId:"quality-master",goal:{text:"two"}},
  {masterId:"language-master",goal:{text:"three"}}
 ],{maxConcurrency:99});
 assert.equal(executed.maxConcurrency,2);
 assert.equal(executed.requestedMaxConcurrency,99);
 assert.ok(peak<=2);
 assert.ok(council.listMasters().filter(x=>x.tier==="secondary").every(x=>x.parentId==="primary"));
 council.messageBus.close();
});

test("default Master network separates primary conductor from seven domain Masters", async () => {
 const core=new OpenMindCore();
 const registry={listCapabilities:()=>[],dispatch:async()=>({ok:true})};
 const {createOpenMindMasterNetwork}=await import("../../registry.js");
 const network=await createOpenMindMasterNetwork({core,registry});
 const masters=network.listMasters();
 assert.equal(masters.filter(item=>item.tier==="primary").length,1);
 assert.equal(masters.filter(item=>item.tier==="secondary").length,7);
 assert.deepEqual(masters.filter(item=>item.tier==="secondary").map(item=>item.domain).sort(),
  ["engineering","knowledge","language","models","multimodal","quality","workflow"]);
 assert.equal(network.agentRegistrationReport.registered.length,6);
 assert.equal(network.agentRegistrationReport.errors.length,0);
 const training=core.getService("openmind.nonGenerativeAICompetencyTraining");
 assert.ok(training);
 assert.equal(training,network.nonGenerativeAICompetencyTraining);
 assert.equal(training.getCoverageReport().status,"COVERAGE_COMPLETE");
 assert.equal(training.getCoverageReport().targetCount,25);
 assert.ok(AgentRegistry.getUniversalCompetencyTrainingPlan("bot:study-tutor"));
 const participants=network.messageBus.listParticipants();
 assert.equal(participants.filter(item=>item.id.startsWith("om-master:")).length,8);
 const agentParticipants=participants.filter(item=>item.id.startsWith("agent:"));
 assert.equal(agentParticipants.length,6);
 assert.ok(agentParticipants.every(item=>/^OM-FILE-[0-9]{6}$/.test(item.stableFileId)));
 const described=await network.messageBus.request({
  from:"om-master:openmind-primary",to:"agent:local-knowledge",type:"agent.describe"
 });
 assert.equal(described.ok,true);
 assert.equal(described.payload.id,"agent:local-knowledge");
 assert.equal(described.payload.fileId,"om-file:library/agent_systems/local_knowledge_agent/index.js");
 network.messageBus.close();
});

test("provided FileIdentityRegistry is registered on the shared Core", async () => {
 const core=new OpenMindCore();
 const {FileIdentityRegistry}=await import("../../../core_systems/file_identity_registry.js");
 const identities=new FileIdentityRegistry();
 const durableQueue={
  initialized:false,
  async initialize(){this.initialized=true;},
  async enqueue(){return {duplicate:false};},
  async claim(){return [];},
  async acknowledge(){return true;},
  async fail(){return {status:"retry_scheduled"};}
 };
 const {createOpenMindMasterNetwork}=await import("../../registry.js");
 const network=await createOpenMindMasterNetwork({
  core,registry:{listCapabilities:()=>[],dispatch:async()=>({ok:true})},identityRegistry:identities,durableQueue,
  resolveIdentityPermissions:async({principal,resource})=>({subject:principal.id,resourceId:resource.id,actions:["identity.read"]}),
  authorizeIdentityAction:async({principal,action})=>principal.id==="identity-user"&&action==="identity.read",
  masterProfiles:[{id:"identity-primary",role:"primary",keywords:[],capability_patterns:[]}]
 });
 assert.equal(identities.loaded,true);
 assert.equal(core.getService("fileIdentityRegistry"),identities);
 assert.equal(core.getService("identityMessageBus"),network.messageBus);
 assert.equal(durableQueue.initialized,true);
 assert.equal(network.messageBus.durableQueue,durableQueue);
 assert.equal(core.getService("durableMessageQueue"),durableQueue);
 assert.equal(core.getService("identityRuntime"),network.identityRuntime);
 assert.equal(network.listMasters()[0].parentId,null);
 const ownRecord=identities.get("library/core_systems/file_identity_registry.js");
 assert.match(ownRecord.stable_id,/^OM-FILE-[0-9]{6}$/);
 assert.equal(identities.getByStableId(ownRecord.stable_id).path,ownRecord.path);
 assert.equal(identities.get(ownRecord.stable_id).file_id,ownRecord.file_id);
 assert.equal(identities.stableIdForPath(ownRecord.path),ownRecord.stable_id);
 const permissionView=await network.identityRuntime.getPermissions({
  principal:{type:"user",id:"identity-user"},reference:ownRecord.stable_id
 });
 assert.equal(permissionView.ok,true);
 assert.deepEqual(permissionView.permissions.actions,["identity.read"]);
 const permissionDecision=await network.identityRuntime.checkPermission({
  principal:{type:"user",id:"identity-user"},action:"identity.read",reference:ownRecord.stable_id
 });
 assert.equal(permissionDecision.allowed,true);
 const primaryIdentity=network.identityRuntime.identify("om-master:identity-primary");
 assert.equal(primaryIdentity.ok,true);
 assert.equal(primaryIdentity.kind,"runtime_participant");
 network.messageBus.close();
});


test("IdentityMessageBus enqueues and drains durable request messages through a leased queue",async()=>{
 const stored=[];
 const queue={
  async enqueue(item){if(stored.some(existing=>existing.id===item.id))return {duplicate:true};stored.push({...item,status:"pending",message_type:item.type,trace_id:item.traceId});return {duplicate:false};},
  async claim({workerId}){const batch=stored.filter(item=>item.status==="pending");for(const item of batch){item.status="processing";item.worker=workerId;}return batch.map(item=>({...item}));},
  async acknowledge({id,workerId}){const item=stored.find(x=>x.id===id);if(!item||item.worker!==workerId)return false;item.status="delivered";return true;},
  async fail({id,workerId,error}){const item=stored.find(x=>x.id===id);if(!item||item.worker!==workerId)return {status:"lease_lost"};item.status="pending";item.error=error;return {status:"retry_scheduled"};}
 };
 const bus=new IdentityMessageBus({durableQueue:queue});
 let received=null;
 bus.register({id:"om-master:primary",fileId:"om-file:library/agent_systems/registry.js",role:"master-primary",allowedTypes:[],handler:async()=>({ok:true})});
 bus.register({id:"agent:knowledge",fileId:"om-file:library/agent_systems/local_knowledge_agent/index.js",role:"specialist-agent",allowedTypes:["agent.message"],handler:async envelope=>{received=envelope.payload;return {accepted:true};}});
 const queued=await bus.enqueueDurable({from:"om-master:primary",to:"agent:knowledge",type:"agent.message",payload:{text:"retrieve this"},traceId:"durable-test-1"});
 assert.equal(queued.status,"queued");
 const duplicate=await bus.enqueueDurable({from:"om-master:primary",to:"agent:knowledge",type:"agent.message",payload:{text:"retrieve this"},traceId:"durable-test-1"});
 assert.equal(duplicate.duplicate,true);
 const processed=await bus.processDurableQueue({workerId:"worker-test",limit:5});
 assert.equal(processed.status,"completed");
 assert.equal(processed.delivered,1);
 assert.equal(received.text,"retrieve this");
 assert.equal(stored[0].status,"delivered");
 bus.close();
});

test("federated HTTP transport delivers authenticated messages between server nodes",async()=>{
 const secret="test-federation-secret-that-is-long-enough-123456";
 let received=null,acceptedEnvelope=null;
 const serverB=new FederatedHttpTransportHub({nodeId:"server-b",peers:[{id:"server-a",url:"https://server-a.example/messages",secret,participantIds:["agent:a"]}]});
 const serverA=new FederatedHttpTransportHub({nodeId:"server-a",peers:[{id:"server-b",url:"https://server-b.example/messages",secret,participantIds:["agent:b"]}],
  fetchImpl:async(_url,init)=>{
   const message=JSON.parse(init.body),h=init.headers;
   acceptedEnvelope={peerId:h["x-openmind-peer"],timestamp:h["x-openmind-timestamp"],nonce:h["x-openmind-nonce"],signature:h["x-openmind-signature"],message};
   const result=serverB.accept(acceptedEnvelope);
   return {ok:result.ok,status:result.ok?202:401};
  }});
 const a=serverA.connect("agent:a"),b=serverB.connect("agent:b");
 b.subscribe(message=>{received=message;});
 a.send({kind:"event",type:"agent.message",from:"agent:a",to:"agent:b",data:{text:"hello"},requestId:"federated-1"});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(received?.data?.text,"hello");
 assert.equal(received?.from,"agent:a");
 assert.equal(serverB.accept(acceptedEnvelope).code,"FEDERATION_REPLAY_REJECTED");
 a.close();b.close();serverA.close();serverB.close();
});

test("federated HTTP ingress authenticates and delivers signed peer messages",async()=>{
 const secret="test-federation-secret-that-is-long-enough-123456";
 let received=null;
 const serverB=new FederatedHttpTransportHub({nodeId:"server-b",peers:[{id:"server-a",url:"https://server-a.example/messages",secret,participantIds:["agent:a"]}]});
 const b=serverB.connect("agent:b");
 b.subscribe(message=>{received=message;});
 const serverA=new FederatedHttpTransportHub({nodeId:"server-a",peers:[{id:"server-b",url:"https://server-b.example/messages",secret,participantIds:["agent:b"]}],
  fetchImpl:async(_url,init)=>{
   const headers=new Map(Object.entries(init.headers));
   return serverB.handleHttpRequest({method:"POST",headers:{get:name=>headers.get(name)},text:async()=>init.body});
  }});
 const a=serverA.connect("agent:a");
 a.send({kind:"event",type:"agent.message",from:"agent:a",to:"agent:b",data:{text:"through HTTP ingress"},requestId:"federated-http-1"});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(received?.data?.text,"through HTTP ingress");
 const rejected=await serverB.handleHttpRequest({method:"GET",headers:{get:()=>null},text:async()=>""});
 assert.equal(rejected.status,405);
 a.close();b.close();serverA.close();serverB.close();
});

test("federated HTTP transport rejects unknown peers and expired timestamps",()=>{
 const hub=new FederatedHttpTransportHub({nodeId:"server-b",peers:[{id:"server-a",url:"https://server-a.example/messages",secret:"test-federation-secret-that-is-long-enough-123456"}],now:()=>100000});
 assert.equal(hub.accept({peerId:"unknown",timestamp:100000,nonce:"0123456789abcdef",signature:"0".repeat(64),message:{from:"agent:a",to:"agent:b"}}).code,"UNKNOWN_FEDERATION_PEER");
 assert.equal(hub.accept({peerId:"server-a",timestamp:1,nonce:"0123456789abcdef",signature:"0".repeat(64),message:{from:"agent:a",to:"agent:b"}}).code,"FEDERATION_TIMESTAMP_REJECTED");
 hub.close();
});


test("Master Council promotes a healthy secondary and rebuilds the primary hierarchy",async()=>{
 const makeMaster=id=>({id,async plan(goal){return {ok:true,id,goal};},async run(goal){return {ok:true,id,goal};}});
 const primary=makeMaster("primary");
 const council=new OpenMindMasterCouncil({primary,specialists:[
  {master:makeMaster("knowledge"),id:"knowledge",priority:10,keywords:["knowledge"],domain:"knowledge"},
  {master:makeMaster("quality"),id:"quality",priority:5,keywords:["quality"],domain:"quality"}
 ]});
 const promoted=await council.promoteBestAvailable({
  isHealthy:async({id})=>id==="knowledge",
  reason:"primary health probe failed"
 });
 assert.equal(promoted.ok,true);
 assert.equal(promoted.primaryId,"knowledge");
 assert.equal(promoted.previousPrimaryId,"primary");
 assert.equal(council.primaryId,"knowledge");
 const status=council.getStatus();
 assert.equal(status.totalMasters,3);
 assert.equal(status.primaryCount,1);
 assert.equal(status.secondaryCount,2);
 assert.equal(status.messageBus.participantCount,3);
 const masters=council.listMasters();
 assert.equal(masters.filter(item=>item.role==="primary").length,1);
 assert.equal(masters.find(item=>item.id==="primary").parentId,"knowledge");
 assert.equal(masters.find(item=>item.id==="quality").parentId,"knowledge");
 assert.equal(council.messageBus.listParticipants().find(item=>item.id==="om-master:knowledge").role,"master-primary");
 const response=await council.sendMessage("primary",{fromMasterId:"knowledge",type:"master.describe"});
 assert.equal(response.ok,true);
 assert.equal(response.payload.id,"primary");
 assert.equal(council.promoteMaster("quality",{expectedPrimaryId:"stale-primary"}).code,"PRIMARY_CHANGED");
 council.messageBus.close();
});

test("aggregateResults keeps matching proposals, flags conflicts and never marks drafts executable",()=>{
 const primary={id:"primary",plan:async()=>({ok:true}),run:async()=>({ok:true})};
 const council=new OpenMindMasterCouncil({primary});
 const result=council.aggregateResults([
  {masterId:"knowledge-master",domain:"knowledge",summary:"grounded sources",plan:{nodes:[{id:"retrieve",capability:"search",agentKey:"knowledge-agent",dependsOn:[]},{id:"summarize",capability:"summarize",dependsOn:["retrieve"]}]}},
  {masterId:"workflow-master",domain:"workflow",summary:"workflow plan",plan:{nodes:[{id:"retrieve",capability:"search",agentKey:"knowledge-agent",dependsOn:[]},{id:"publish",capability:"publish",dependsOn:["missing-node"]}]}}
 ]);
 assert.equal(result.status,"needs_review");
 assert.equal(result.nodes.length,3);
 assert.deepEqual(result.nodes.find(node=>node.id==="retrieve").sourceMasters,["knowledge-master","workflow-master"]);
 assert.equal(result.unresolvedDependencies[0].dependency,"missing-node");
 assert.equal(result.executable,false);
 assert.equal(result.requiresPrimaryReview,true);
});

test("aggregateResults rejects conflicting node contracts instead of silently choosing one",()=>{
 const primary={id:"primary",plan:async()=>({ok:true}),run:async()=>({ok:true})};
 const council=new OpenMindMasterCouncil({primary});
 const result=council.aggregateResults([
  {masterId:"knowledge-master",plan:{nodes:[{id:"shared",capability:"read",dependsOn:[]}]}},
  {masterId:"quality-master",plan:{nodes:[{id:"shared",capability:"write",dependsOn:[]}]}}
 ]);
 assert.equal(result.status,"conflicted");
 assert.equal(result.conflicts.length,1);
 assert.equal(result.conflicts[0].nodeId,"shared");
 assert.equal(result.executable,false);
});


test("master council aggregates cross-master execution results and preserves partial failures", async () => {
 const primary={id:"primary",plan:async()=>({ok:true}),run:async()=>({ok:true})};
 const council=new OpenMindMasterCouncil({primary});
 const aggregate=council.aggregateMasterResults([
  {taskId:"k-1",masterId:"knowledge-master",domain:"knowledge",status:"fulfilled",
   result:{ok:true,summary:"Found three grounded sources.",output:{text:"Knowledge result."},
    artifacts:[{id:"shared-report",content:"source-backed"}]}},
  {taskId:"q-1",masterId:"quality-master",domain:"quality",status:"fulfilled",
   result:{ok:true,summary:"Validation passed.",artifacts:[{id:"shared-report",content:"different-version"}]}},
  {taskId:"w-1",masterId:"workflow-master",domain:"workflow",status:"rejected",
   error:{code:"MASTER_TIMEOUT"}}
 ]);
 assert.equal(aggregate.status,"partial");
 assert.equal(aggregate.successful,2);
 assert.equal(aggregate.failed,1);
 assert.deepEqual(aggregate.sourceMasters,["knowledge-master","quality-master","workflow-master"]);
 assert.equal(aggregate.summaries.length,2);
 assert.equal(aggregate.conflicts.length,1);
 assert.equal(aggregate.conflicts[0].artifactId,"shared-report");
 assert.equal(aggregate.requiresPrimaryReview,true);
 assert.equal(aggregate.executable,false);
 assert.equal(aggregate.contributions.length,3);
});

test("master result aggregation reports an empty input without fabricating a result", () => {
 const primary={id:"primary",plan:async()=>({ok:true}),run:async()=>({ok:true})};
 const council=new OpenMindMasterCouncil({primary});
 const result=council.aggregateMasterResults([]);
 assert.equal(result.status,"empty");
 assert.equal(result.total,0);
 assert.deepEqual(result.contributions,[]);
});
