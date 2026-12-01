import test from "node:test";
import assert from "node:assert/strict";
import { UnifiedBotRuntime, TaskBotSkillPromptLoader } from "../index.js";
import { NativeBotCapabilityAgent } from "../../native_bot_capability_agent/index.js";
import { AgentRegistry, ComponentRegistry, componentLoadReport } from "../../registry.js";

const botIds=[
  "research-analyst","study-tutor","software-engineer","document-analyst","content-studio",
  "voice-assistant","multimodal-observer","project-coordinator","robotics-researcher"
];
const bots=botIds.map(id=>({
  id,name:id,mission:"test mission",roles:["specialist"],workflow:["receive","execute","report"],
  native_composition:{registered_agent_ids:id==="study-tutor"?["local-knowledge-agent"]:[]}
}));
function makeRegistry({dispatch=null,capability="search-local-knowledge"}={}) {
  return {
    listCapabilities(){return [{capability,agentKey:"local-knowledge",componentId:"local-knowledge-agent"}];},
    detectIntent(){return null;},
    async dispatch(intent,payload,options){return dispatch?dispatch(intent,payload,options):{answer:"Local evidence result",records:[]};}
  };
}
const componentRegistry={
  get(id){return id==="local-knowledge-agent"?{id,type:"agent",enabled:true,manifest:{agent_key:"local-knowledge"}}:null;}
};

test("task bots receive and retain messages from trusted external runtime participants",()=>{
  const runtime=new UnifiedBotRuntime({bots});
  const message=runtime.receiveMessage({from:"om-master:openmind-primary",to:"study-tutor",taskId:"task-42",content:"Explain the algebra step."});
  assert.equal(message.from,"om-master:openmind-primary");
  assert.equal(message.to,"study-tutor");
  assert.equal(runtime.getMessages({botId:"study-tutor"}).length,1);
  assert.throws(()=>runtime.receiveMessage({from:"study-tutor",to:"research-analyst",content:"use sendMessage"}),/sendMessage/);
  assert.throws(()=>runtime.receiveMessage({from:"om-master:openmind-primary",to:"missing-bot",content:"unknown"}),/recipient/);
});

test("all nine registered bots load without being falsely marked READY",()=>{
  const runtime=new UnifiedBotRuntime({bots});
  const status=runtime.getStatus();
  assert.equal(status.total,9);
  assert.equal(status.ready,0);
  assert.equal(status.unavailable,9);
  assert.ok(status.bots.every(bot=>bot.handlerRegistered===true&&bot.canExecuteTask===false));
});

test("a bot can execute only a capability declared by its own loaded composition",async()=>{
  const runtime=new UnifiedBotRuntime({bots,registry:makeRegistry(),componentRegistry});
  const result=await runtime.run({
    botId:"study-tutor",
    input:{capability:"search-local-knowledge",query:"Newton",records:[]}
  });
  assert.equal(result.ok,true);
  assert.equal(result.mode,"local-agent");
  assert.equal(result.capability,"search-local-knowledge");
  assert.equal(result.answer,"Local evidence result");
});

test("a capability not registered for the selected bot is denied instead of falling back",async()=>{
  const runtime=new UnifiedBotRuntime({bots,registry:makeRegistry(),componentRegistry});
  const result=await runtime.run({
    botId:"study-tutor",
    input:{capability:"execute-shell",command:"echo unsafe"}
  });
  assert.equal(result.ok,false);
  assert.equal(result.code,"BOT_CAPABILITY_NOT_REGISTERED");
});

test("local agent policy denial prevents dispatch",async()=>{
  let dispatched=false;
  const registry=makeRegistry({dispatch(){dispatched=true;return{answer:"should not run"};}});
  const runtime=new UnifiedBotRuntime({
    bots,registry,componentRegistry,
    policy:({action})=>action!=="local_read"
  });
  const result=await runtime.run({
    botId:"study-tutor",
    input:{capability:"search-local-knowledge",query:"test"}
  });
  assert.equal(result.code,"LOCAL_AGENT_POLICY_DENIED");
  assert.equal(dispatched,false);
});

test("missing model and missing local handler return explicit unavailable status",async()=>{
  const runtime=new UnifiedBotRuntime({bots});
  const result=await runtime.run({botId:"content-studio",input:{brief:"Write a report"}});
  assert.equal(result.ok,false);
  assert.equal(result.code,"BOT_CAPABILITY_UNAVAILABLE");
});

test("configured generative conversation powers text tasks and retries transient provider errors",async()=>{
  let calls=0;
  const conversation={
    async reply(){
      calls+=1;
      if(calls===1) throw Object.assign(new Error("temporary provider timeout"),{code:"PROVIDER_TIMEOUT"});
      return {ok:true,message:"Generated answer",providerId:"test-provider",model:"test-model"};
    }
  };
  const runtime=new UnifiedBotRuntime({bots,conversation,maxRetries:1});
  const result=await runtime.run({botId:"study-tutor",input:{question:"Explain Newton"}});
  assert.equal(result.ok,true);
  assert.equal(result.answer,"Generated answer");
  assert.equal(result.attempts,2);
  assert.equal(calls,2);
});

test("provider failure is not converted into a synthetic successful answer",async()=>{
  const conversation={async reply(){return{ok:false,status:"unavailable",code:"MODEL_PROVIDER_NOT_CONFIGURED"};}};
  const runtime=new UnifiedBotRuntime({bots,conversation});
  const result=await runtime.run({botId:"content-studio",input:{brief:"Write a report"}});
  assert.equal(result.ok,false);
  assert.equal(result.code,"MODEL_PROVIDER_NOT_CONFIGURED");
});

test("a hung model call is bounded by the task timeout",async()=>{
  const conversation={async reply(){return new Promise(()=>{});}};
  const runtime=new UnifiedBotRuntime({bots,conversation,timeoutMs:100});
  const result=await runtime.run({botId:"study-tutor",input:{question:"timeout test"}});
  assert.equal(result.ok,false);
  assert.equal(result.code,"BOT_TIMEOUT");
  assert.equal(runtime.getStatus().activeRuns,0);
});

test("voice and multimodal inputs require actual adapters",async()=>{
  const runtime=new UnifiedBotRuntime({bots});
  const voice=await runtime.run({botId:"voice-assistant",input:{audio:"audio-bytes"}});
  const image=await runtime.run({botId:"multimodal-observer",input:{image:"image-bytes"}});
  assert.equal(voice.ok,false);
  assert.equal(voice.code,"MODALITY_ADAPTER_UNAVAILABLE");
  assert.equal(image.ok,false);
  assert.equal(image.code,"MODALITY_ADAPTER_UNAVAILABLE");
});

test("a configured ASR adapter returns only the transcript it actually produced",async()=>{
  const runtime=new UnifiedBotRuntime({
    bots,
    tools:{speechToText:async()=>({ok:true,transcript:"Xin chào"})}
  });
  const result=await runtime.run({botId:"voice-assistant",input:{audio:"audio-bytes"}});
  assert.equal(result.ok,true);
  assert.equal(result.mode,"modality-adapter-only");
  assert.equal(result.transcript,"Xin chào");
});

test("write-oriented tasks are delegated to HostAgent and use a trusted injected principal",async()=>{
  let received=null;
  const hostAgent={async run(goal,options){received={goal,options};return{ok:true,status:"completed",execution:{status:"completed"}};}};
  const runtime=new UnifiedBotRuntime({
    bots,hostAgent,
    principalResolver:async()=>({id:"trusted-host-principal",scopeId:"repo-write"}),
    core:{createRunContext:options=>({principal:options.principal,requestId:options.requestId})}
  });
  const result=await runtime.run({
    botId:"software-engineer",
    input:{text:"apply the reviewed patch",hostGoal:{intent:"apply-reviewed-patch"},principal:{id:"untrusted-user"}}
  });
  assert.equal(result.ok,true);
  assert.equal(received.options.principal.id,"trusted-host-principal");
  assert.equal(received.goal.intent,"apply-reviewed-patch");
});

test("HostAgent execution fails closed when a trusted principal resolver is absent",async()=>{
  const runtime=new UnifiedBotRuntime({bots,hostAgent:{async run(){throw new Error("must not run");}}});
  const result=await runtime.run({botId:"software-engineer",input:{text:"write",hostGoal:{intent:"write"}}});
  assert.equal(result.ok,false);
  assert.equal(result.code,"HOST_AGENT_OR_TRUSTED_PRINCIPAL_UNAVAILABLE");
});

test("delegation is bounded, excludes the source bot and records only real handoffs",async()=>{
  const runtime=new UnifiedBotRuntime({bots,maxDelegations:2});
  const result=await runtime.collaborate({
    from:"project-coordinator",
    botIds:["project-coordinator","research-analyst","study-tutor","software-engineer"],
    input:{goal:"review task"},
    delegationDepth:1
  });
  assert.equal(result.results.length,2);
  assert.equal(runtime.getMessages().length,2);
  assert.equal(result.ok,false);
  const tooDeep=await runtime.collaborate({
    from:"project-coordinator",botIds:["research-analyst"],input:{goal:"loop"},delegationDepth:MAX_DEPTH_FOR_TEST
  });
  assert.equal(tooDeep.code,"DELEGATION_DEPTH_EXCEEDED");
});

const MAX_DEPTH_FOR_TEST=3;

test("project execution requires explicit bot targets instead of inventing a task graph",async()=>{
  const runtime=new UnifiedBotRuntime({bots});
  const result=await runtime.runProject({goal:"Coordinate a project"});
  assert.equal(result.ok,false);
  assert.equal(result.code,"PROJECT_BOT_LIST_REQUIRED");
});

test("unknown bot and empty inputs are handled",async()=>{
  const runtime=new UnifiedBotRuntime({bots});
  assert.equal((await runtime.run({botId:"unknown",input:{text:"x"}})).code,"BOT_NOT_FOUND");
  await assert.rejects(()=>runtime.run({botId:"content-studio",input:{}}),/non-empty text/);
});


test("catalog-backed AgentRegistry loads native capabilities and all nine bots execute against it",async()=>{
  const nativeComponent=ComponentRegistry.get("native-bot-capability-agent");
  assert.ok(nativeComponent);
  assert.equal(nativeComponent.enabled,true);
  assert.equal(nativeComponent.manifest.agent_key,"native-bot-capabilities");
  assert.ok(AgentRegistry.getAgent("native-bot-capabilities"));
  assert.equal(componentLoadReport.agentErrors.some(item=>item.id==="native-bot-capability-agent"),false);
  const registered=AgentRegistry.listCapabilities()
    .filter(item=>item.agentKey==="native-bot-capabilities")
    .map(item=>item.capability).sort();
  assert.deepEqual(registered,Object.keys(NativeBotCapabilityAgent.agentInfo.capabilities).sort());
  const nativeBots=botIds.map(id=>({
    id,name:id,mission:"catalog integration test",
    native_composition:{registered_agent_ids:["native-bot-capability-agent"]}
  }));
  const runtime=new UnifiedBotRuntime({
    bots:nativeBots,registry:AgentRegistry,componentRegistry:ComponentRegistry
  });
  const assignments={
    "research-analyst":["structure-research-sources",{sources:[{title:"Supplied source",url:"https://example.test"}]}],
    "study-tutor":["solve-arithmetic-expression",{expression:"2 + 3 * 4"}],
    "software-engineer":["review-code-snippet",{code:"const answer = 42;"}],
    "document-analyst":["analyze-text-document",{text:"# Heading\nA supplied document."}],
    "content-studio":["build-content-outline",{brief:"Explain a topic",sections:3}],
    "voice-assistant":["normalize-transcript",{transcript:"Xin   chào !"}],
    "multimodal-observer":["validate-modality-envelope",{modality:"image",metadata:{mimeType:"image/png"}}],
    "project-coordinator":["validate-project-task-graph",{tasks:[{id:"build",dependsOn:[]},{id:"test",dependsOn:["build"]}]}],
    "robotics-researcher":["simulate-constant-acceleration",{initialVelocity:1,acceleration:2,durationSeconds:2,steps:2}]
  };
  for(const [botId,[capability,input]] of Object.entries(assignments)){
    const result=await runtime.run({botId,input:{...input,capability}});
    assert.equal(result.ok,true,botId+" must run through the real catalog registry");
    assert.equal(result.capability,capability);
    assert.equal(result.result.ok,true);
  }
});


test("project coordinator validates an explicit task DAG and executes assigned bots in dependency order",async()=>{
  const nativeBots=botIds.map(id=>({
    id,name:id,mission:"project integration test",
    native_composition:{registered_agent_ids:["native-bot-capability-agent"]}
  }));
  const runtime=new UnifiedBotRuntime({
    bots:nativeBots,registry:AgentRegistry,componentRegistry:ComponentRegistry
  });
  const result=await runtime.runProject({
    goal:"Run a small verified project",
    tasks:[
      {
        id:"sources",title:"Structure supplied research sources",botId:"research-analyst",
        dependsOn:[],input:{capability:"structure-research-sources",sources:[{title:"Example",url:"https://example.test"}]}
      },
      {
        id:"calculation",title:"Check a numeric expression",botId:"study-tutor",
        dependsOn:["sources"],input:{capability:"solve-arithmetic-expression",expression:"5 * (2 + 1)"}
      }
    ]
  });
  assert.equal(result.ok,true);
  assert.deepEqual(result.executionOrder,["sources","calculation"]);
  assert.equal(result.results[0].result.ok,true);
  assert.equal(result.results[1].result.result.result,15);
});

test("project coordinator rejects cycles, missing bot assignments and unapproved targets before execution",async()=>{
  const nativeBots=botIds.map(id=>({
    id,name:id,mission:"project validation test",
    native_composition:{registered_agent_ids:["native-bot-capability-agent"]}
  }));
  const runtime=new UnifiedBotRuntime({
    bots:nativeBots,registry:AgentRegistry,componentRegistry:ComponentRegistry
  });
  const cycle=await runtime.runProject({
    goal:"Cycle test",
    tasks:[
      {id:"a",botId:"research-analyst",dependsOn:["b"]},
      {id:"b",botId:"study-tutor",dependsOn:["a"]}
    ]
  });
  assert.equal(cycle.code,"PROJECT_GRAPH_VALIDATION_FAILED");
  const missing=await runtime.runProject({
    goal:"Missing assignment",
    tasks:[{id:"a",dependsOn:[]}]
  });
  assert.equal(missing.code,"PROJECT_TASK_BOT_REQUIRED");
  const denied=await runtime.runProject({
    goal:"Allowlist test",botIds:["research-analyst"],
    tasks:[{id:"a",botId:"study-tutor",dependsOn:[],input:{capability:"solve-arithmetic-expression",expression:"1+1"}}]
  });
  assert.equal(denied.code,"PROJECT_TASK_BOT_NOT_ALLOWED");
});

test("task-bot Skill/Prompt registry is visible but draft guidance is not activated",async()=>{
  const runtime=new UnifiedBotRuntime({
    bots,
    conversation:{async reply(){return{ok:true,message:"Draft-safe answer"};}}
  });
  const status=runtime.getBotStatus("study-tutor").skillPromptResources;
  assert.equal(status.registered,true);
  assert.equal(status.activated,false);
  assert.equal(status.status,"DRAFT_REVIEW_REQUIRED");
  const result=await runtime.run({botId:"study-tutor",input:{question:"Explain a concept"}});
  assert.equal(result.ok,true);
  assert.equal(result.skillPromptResources.status,"DRAFT_REVIEW_REQUIRED");
  assert.equal(result.skillPromptResources.applied,false);
});

test("approved task-bot Skill and Prompt are cross-checked and injected into generation",async()=>{
  const botId="study-tutor";
  const registry={
    schemaVersion:1,status:"APPROVED",
    entries:[{
      botId,skillId:"study-tutor-skill",promptId:"study-tutor-prompt",
      skillPath:"skills/task-bots/study-tutor/study-tutor-skill.md",
      promptPath:"prompts/task-bots/study-tutor/study-tutor-prompt.md",status:"approved"
    }]
  };
  const skill=[
    "---","id: study-tutor-skill","kind: task-bot-skill","bot_id: study-tutor",
    "prompt_id: study-tutor-prompt","status: approved","---","Approved skill instruction."
  ].join("\n");
  const prompt=[
    "---","id: study-tutor-prompt","kind: task-bot-prompt","bot_id: study-tutor",
    "skill_id: study-tutor-skill","status: approved","---","Approved prompt instruction."
  ].join("\n");
  const loader=new TaskBotSkillPromptLoader({
    repositoryRoot:"/virtual/repository",registry,
    readFileImpl:async path=>{
      const value=String(path).replace(/\\/g,"/");
      if(value.endsWith("/skills/task-bots/study-tutor/study-tutor-skill.md"))return skill;
      if(value.endsWith("/prompts/task-bots/study-tutor/study-tutor-prompt.md"))return prompt;
      throw new Error("Unexpected resource path: "+value);
    }
  });
  let request=null;
  const runtime=new UnifiedBotRuntime({
    bots,taskBotResourceLoader:loader,
    conversation:{async reply(value){request=value;return{ok:true,message:"Approved guidance used"};}}
  });
  const result=await runtime.run({botId,input:{question:"Explain a topic"}});
  assert.equal(result.ok,true);
  assert.equal(result.skillPromptResources.activated,true);
  assert.equal(result.skillPromptResources.applied,true);
  assert.match(request.systemPrompt,/Approved skill instruction/);
  assert.match(request.systemPrompt,/Approved prompt instruction/);
  assert.match(request.systemPrompt,/cannot grant tools, permissions or execution authority/);
});

test("task-bot Skill/Prompt loader rejects traversal and mismatched frontmatter",async()=>{
  const invalidRegistry={
    schemaVersion:1,status:"APPROVED",
    entries:[{
      botId:"study-tutor",skillId:"study-tutor-skill",promptId:"study-tutor-prompt",
      skillPath:"skills/task-bots/../secret.md",
      promptPath:"prompts/task-bots/study-tutor/prompt.md",status:"approved"
    }]
  };
  assert.throws(()=>new TaskBotSkillPromptLoader({registry:invalidRegistry,repositoryRoot:"/virtual/repository"}),/invalid|outside|escapes/i);
  const registry={
    schemaVersion:1,status:"APPROVED",
    entries:[{
      botId:"study-tutor",skillId:"study-tutor-skill",promptId:"study-tutor-prompt",
      skillPath:"skills/task-bots/study-tutor/skill.md",
      promptPath:"prompts/task-bots/study-tutor/prompt.md",status:"approved"
    }]
  };
  const loader=new TaskBotSkillPromptLoader({
    repositoryRoot:"/virtual/repository",registry,
    readFileImpl:async path=>String(path).includes("/skills/")
      ?"---\nid: wrong-id\nkind: task-bot-skill\nbot_id: study-tutor\nprompt_id: study-tutor-prompt\nstatus: approved\n---\nBody"
      :"---\nid: study-tutor-prompt\nkind: task-bot-prompt\nbot_id: study-tutor\nskill_id: study-tutor-skill\nstatus: approved\n---\nBody"
  });
  await assert.rejects(()=>loader.loadForBot("study-tutor"),/frontmatter does not match registry/);
});

