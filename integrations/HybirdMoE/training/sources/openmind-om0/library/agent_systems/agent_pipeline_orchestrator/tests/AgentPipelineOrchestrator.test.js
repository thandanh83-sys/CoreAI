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

test("single Master factory rejects model-less construction", async () => {
 const core=new OpenMindCore();
 await assert.rejects(
  () => createOpenMindMaster({core,model:"openmind-om0"}),
  /A single native openmind-om0 provider is required/
 );
});

test("factory wires indexed agents, provider-backed planning and text generation through shared Core", async () => {
 const core=new OpenMindCore();
 const calls=[];
 const master=await createOpenMindMaster({
  core,
  model:"openmind-om0",
  providers:[{
   id:"openmind-native-om0",
   localOnly:true,
   transport:"native-stdio",
   operations:["generate-plan","generate-text"],
   capabilities:["text-generation"],
   models:["openmind-om0"],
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

test("native local provider powers chat, generated plans and approved agent dispatch through Master", async () => {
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
  providers:[{
   id:"openmind-native-om0",localOnly:true,transport:"native-stdio",
   operations:["generate-plan","generate-text"],capabilities:["text-generation"],models:["openmind-om0"],
   invoke:async ({operation})=>{
    modelCalls.push(operation);
    if(operation==="generate-plan") return {
     intent:"research-topic",summary:"Search the indexed local knowledge capability.",
     rationale:"One read-only capability is enough.",
     nodes:[{id:"retrieve",capability:"search-local-notes",agentKey:"knowledge-agent",dependsOn:[],requiresApproval:false}]
    };
    return {text:"OpenMind local AI is ready.",model:"openmind-om0"};
   }
  }],
  model:"openmind-om0",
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
 assert.deepEqual(modelCalls,["generate-text","generate-plan","generate-plan"]);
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




test("legacy multi-Master APIs reject construction and network creation", async () => {
  const { OpenMindMasterCouncil } = await import("../index.js");
  assert.throws(
    () => new OpenMindMasterCouncil(),
    error => error?.code === "SINGLE_INTELLIGENCE_ONLY"
  );
  const { createOpenMindMasterNetwork } = await import("../../registry.js");
  await assert.rejects(
    () => createOpenMindMasterNetwork(),
    error => error?.code === "SINGLE_INTELLIGENCE_ONLY"
  );
});
