import test from "node:test";
import assert from "node:assert/strict";
import {
  ModelProviderRouter, GenerativeAI, GenerativeConversation,
  createOpenAICompatibleProvider
} from "../index.js";

const adapter = (id, extra = {}) => ({
  id,
  operations: ["responses.create"],
  capabilities: ["text", "structured-output"],
  models: ["gpt-oss-20b", "gpt-4.1"],
  priority: 0,
  invoke: async input => ({adapter: id, input}),
  ...extra
});

test("selects the highest-priority adapter matching operation, model and capabilities", () => {
  const router = new ModelProviderRouter({providers:[
    adapter("low", {priority:1}),
    adapter("high", {priority:10, capabilities:["text"]}),
    adapter("wrong", {priority:100, operations:["audio.speech"]})
  ]});
  const result = router.resolve({
    operation:"responses.create",
    model:"gpt-oss-20b",
    requiredCapabilities:["text"]
  });
  assert.equal(result.ok, true);
  assert.equal(result.provider.id, "high");
  assert.deepEqual(result.alternatives.map(item => item.id), ["low"]);
});

test("uses an explicit preferred provider instead of priority ordering", () => {
  const router = new ModelProviderRouter({providers:[
    adapter("first", {priority:100}),
    adapter("preferred", {priority:1})
  ]});
  assert.equal(router.resolve({operation:"responses.create",preferredProvider:"preferred"}).provider.id, "preferred");
});

test("does not silently fall back when a preferred provider is unavailable", () => {
  const router = new ModelProviderRouter({providers:[adapter("available")]});
  assert.deepEqual(
    router.resolve({operation:"responses.create",preferredProvider:"missing"}),
    {ok:false,code:"PREFERRED_PROVIDER_UNAVAILABLE",providerId:"missing"}
  );
});

test("filters disabled and explicitly excluded providers", () => {
  const router = new ModelProviderRouter({providers:[
    adapter("disabled", {enabled:false,priority:50}),
    adapter("excluded", {priority:40}),
    adapter("usable", {priority:1})
  ]});
  assert.equal(router.resolve({operation:"responses.create",excludedProviders:["excluded"]}).provider.id, "usable");
  assert.equal(router.list().some(item => item.id === "disabled"), false);
  assert.equal(router.list({enabledOnly:false}).length, 3);
});

test("returns a stable no-match result for unsupported models or operations", () => {
  const router = new ModelProviderRouter({providers:[adapter("provider")]});
  assert.deepEqual(router.resolve({operation:"responses.create",model:"unknown"}), {ok:false,code:"NO_PROVIDER_MATCH"});
  assert.deepEqual(router.resolve({operation:"audio.speech"}), {ok:false,code:"NO_PROVIDER_MATCH"});
});

test("invokes the selected adapter once and returns its result", async () => {
  let calls = 0;
  const router = new ModelProviderRouter({providers:[adapter("adapter-a", {
    invoke: async input => { calls += 1; return {accepted:input.request.prompt}; }
  })]});
  const result = await router.invoke({prompt:"hello"}, {operation:"responses.create",model:"gpt-4.1"});
  assert.equal(calls, 1);
  assert.deepEqual(result, {ok:true,providerId:"adapter-a",model:"gpt-4.1",result:{accepted:"hello"}});
});

test("does not replay a failed provider invocation", async () => {
  let failingCalls = 0;
  let fallbackCalls = 0;
  const router = new ModelProviderRouter({providers:[
    adapter("primary", {priority:10,invoke:async () => { failingCalls += 1; throw new Error("provider failed"); }}),
    adapter("secondary", {priority:1,invoke:async () => { fallbackCalls += 1; return "unexpected"; }})
  ]});
  await assert.rejects(router.invoke({prompt:"hello"}, {operation:"responses.create"}), /provider failed/);
  assert.equal(failingCalls, 1);
  assert.equal(fallbackCalls, 0);
});

test("rejects duplicate providers, malformed adapters and invalid selection input", () => {
  assert.throws(() => new ModelProviderRouter({providers:[adapter("same"),adapter("same")]}), /Duplicate provider id/);
  assert.throws(() => new ModelProviderRouter({providers:[{id:"bad",operations:[]}]}), /operations/);
  assert.throws(() => new ModelProviderRouter({providers:[adapter("bad id")]}), /kebab-case/);
  assert.throws(() => new ModelProviderRouter().resolve({operation:""}), /operation is required/);
  assert.throws(() => new ModelProviderRouter().resolve({operation:"x",requiredCapabilities:"text"}), /array/);
});

test("registers, lists and unregisters adapters without exposing invocation functions", () => {
  const router = new ModelProviderRouter();
  assert.equal(router.register(adapter("local-provider")), "local-provider");
  const listed = router.list();
  assert.equal(listed.length, 1);
  assert.equal("invoke" in listed[0], false);
  assert.equal(router.unregister("local-provider"), true);
  assert.equal(router.unregister("local-provider"), false);
});

test("OpenAI-compatible provider sends structured local chat-completions requests", async () => {
  let captured = null;
  const provider = createOpenAICompatibleProvider({
    id:"local-ollama",baseURL:"http://127.0.0.1:11434/v1",model:"gpt-oss:20b",
    fetchImpl:async (url,options) => {
      captured = {url,options,body:JSON.parse(options.body)};
      return {ok:true,status:200,json:async()=>({
        model:"gpt-oss:20b",
        choices:[{message:{content:JSON.stringify({intent:"research-topic",nodes:[]})},finish_reason:"stop"}],
        usage:{prompt_tokens:12,completion_tokens:4}
      })};
    }
  });
  const router = new ModelProviderRouter({providers:[provider]});
  const routed = await router.invoke({
    systemPrompt:"Return JSON only.",input:{goal:"research"},
    outputSchema:{type:"object",required:["intent","nodes"]}
  },{
    operation:"generate-plan",model:"gpt-oss:20b",
    requiredCapabilities:["text-generation","structured-output"]
  });
  assert.equal(captured.url,"http://127.0.0.1:11434/v1/chat/completions");
  assert.equal(captured.options.headers.authorization,undefined);
  assert.equal(captured.body.stream,false);
  assert.equal(captured.body.model,"gpt-oss:20b");
  assert.deepEqual(captured.body.response_format,{type:"json_object"});
  assert.equal(captured.body.messages[0].role,"system");
  assert.match(captured.body.messages[1].content,/INPUT_JSON/);
  assert.match(captured.body.messages[1].content,/OUTPUT_SCHEMA_JSON/);
  assert.equal(routed.result.model,"gpt-oss:20b");
  assert.equal(routed.result.usage.completion_tokens,4);
});

test("OpenAI-compatible provider uses only host-injected bearer credentials", async () => {
  let authorization = null;
  const provider=createOpenAICompatibleProvider({
    id:"remote-model",baseURL:"https://models.example.test/v1",model:"private-model",apiKey:"host-secret",
    fetchImpl:async (_url,options)=>{
      authorization=options.headers.authorization;
      return {ok:true,status:200,json:async()=>({choices:[{message:{content:"hello"}}]})};
    }
  });
  await provider.invoke({request:{prompt:"hello"}});
  assert.equal(authorization,"Bearer host-secret");
});

test("OpenAI-compatible provider rejects insecure remote HTTP and malformed model output", async () => {
  assert.throws(()=>createOpenAICompatibleProvider({
    id:"insecure",baseURL:"http://models.example.test/v1",model:"m"
  }),/HTTPS/);
  const provider=createOpenAICompatibleProvider({
    id:"bad-response",model:"local",
    fetchImpl:async()=>({ok:true,status:200,json:async()=>({choices:[]})})
  });
  await assert.rejects(provider.invoke({request:{prompt:"hello"}}),error=>error.code==="MODEL_PROVIDER_INVALID_RESPONSE");
});

test("probes provider reachability and configured model availability without invoking generation", async () => {
  let observed = null;
  const provider = createOpenAICompatibleProvider({
    id: "probe-local",
    baseURL: "http://127.0.0.1:11434/v1",
    model: "qwen2.5:3b",
    apiKey: "host-secret",
    fetchImpl: async (url, options) => {
      observed = { url, options };
      return { ok: true, status: 200, json: async () => ({ data: [{ id: "qwen2.5:3b" }] }) };
    }
  });
  const router = new ModelProviderRouter({ providers: [provider] });
  const result = await router.probe("probe-local");
  assert.equal(result.ok, true);
  assert.equal(result.status, "reachable");
  assert.equal(result.modelAvailable, true);
  assert.equal(observed.url, "http://127.0.0.1:11434/v1/models");
  assert.equal(observed.options.method, "GET");
  assert.equal(observed.options.headers.authorization, "Bearer host-secret");
  assert.equal(observed.options.redirect, "error");
});

test("reports provider model mismatch and missing health probes without fallback", async () => {
  const provider = createOpenAICompatibleProvider({
    id: "probe-missing-model",
    baseURL: "http://127.0.0.1:11434/v1",
    model: "configured-model",
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ data: [{ id: "another-model" }] }) })
  });
  const router = new ModelProviderRouter({ providers: [provider, adapter("no-probe")] });
  assert.equal((await router.probe("probe-missing-model")).modelAvailable, false);
  assert.equal((await router.probe("no-probe")).code, "PROVIDER_HEALTH_CHECK_UNAVAILABLE");
  assert.equal((await router.probe("unknown")).code, "PROVIDER_NOT_REGISTERED");
});

test("CLI health command probes the configured model endpoint without generation", async () => {
  const { runOpenMindCLI } = await import("../index.js");
  let output = "";
  const result = await runOpenMindCLI(["health"], {
    env: {
      OPENMIND_MODEL: "local-model",
      OPENMIND_BASE_URL: "http://127.0.0.1:8765/v1",
      OPENMIND_TIMEOUT_MS: "5000"
    },
    output: { write: value => { output += value; } },
    fetchImpl: async (url, options) => {
      assert.equal(url, "http://127.0.0.1:8765/v1/models");
      assert.equal(options.method, "GET");
      return { ok: true, status: 200, json: async () => ({ data: [{ id: "local-model" }] }) };
    }
  });
  assert.equal(result.ok, true);
  assert.match(output, /"connectivity": "reachable"/);
  assert.match(output, /"modelAvailable": true/);
});

test("GenerativeConversation bounds history and isolates sessions", async () => {
  const seen=[];
  const router=new ModelProviderRouter({providers:[{
    id:"conversation-model",operations:["generate-text"],capabilities:["text-generation"],models:["chat-model"],
    invoke:async({request})=>{
      seen.push(request.messages.map(message=>({...message})));
      return {text:"reply-"+seen.length,model:"chat-model"};
    }
  }]});
  const ai=new GenerativeAI({router,model:"chat-model"});
  const conversation=new GenerativeConversation({
    generativeAI:ai,systemPrompt:"Use short answers.",maxHistoryMessages:2,maxSessions:2
  });
  const first=await conversation.reply({sessionId:"session-a",message:"first"});
  const second=await conversation.reply({sessionId:"session-a",message:"second"});
  const third=await conversation.reply({sessionId:"session-b",message:"other"});
  assert.equal(first.message,"reply-1");
  assert.equal(second.message,"reply-2");
  assert.equal(third.message,"reply-3");
  assert.equal(seen[1].length,4);
  assert.equal(seen[1][1].content,"first");
  assert.equal(seen[1][2].content,"reply-1");
  assert.equal(conversation.getHistory("session-a").length,2);
  assert.equal(conversation.getHistory("session-b").length,2);
  assert.equal(conversation.clear("session-a"),true);
  assert.deepEqual(conversation.getHistory("session-a"),[]);
});

test("conversation serializes turns per session and stores only successful model replies", async () => {
  let active=0,maxActive=0,calls=0;
  const router=new ModelProviderRouter({providers:[{
    id:"queued-model",operations:["generate-text"],capabilities:["text-generation"],
    invoke:async()=>{
      active+=1;maxActive=Math.max(maxActive,active);
      await new Promise(resolve=>setTimeout(resolve,5));
      active-=1;calls+=1;
      if(calls===1)throw new Error("offline");
      return {text:"ok"};
    }
  }]});
  const conversation=new GenerativeConversation({generativeAI:new GenerativeAI({router})});
  const [failed,success]=await Promise.all([
    conversation.reply({sessionId:"queue",message:"one"}),
    conversation.reply({sessionId:"queue",message:"two"})
  ]);
  assert.equal(failed.ok,false);
  assert.equal(success.ok,true);
  assert.equal(maxActive,1);
  assert.equal(conversation.getHistory("queue").length,2);
});


test("OpenMind CLI wires a local provider to conversation and model-generated plans",async()=>{
 const {createOpenMindRuntime,resolveOpenMindRuntimeConfig,runOpenMindCLI}=await import("../index.js");
 const {OpenMindCore}=await import("../../../core_systems/component_registry.js");
 const core=new OpenMindCore(),seen=[];
 const registry={
  getAllAgentKeys:()=>["knowledge-agent"],
  listCapabilities:()=>[{capability:"search-local-notes",agentKey:"knowledge-agent",agentName:"Knowledge Agent"}],
  dispatch:async()=>({ok:true})
 };
 const fetchImpl=async(_url,options)=>{
  const body=JSON.parse(options.body);seen.push(body);
  const plan=body.messages.some(m=>m.content.includes("OUTPUT_SCHEMA_JSON"));
  return {ok:true,status:200,json:async()=>({model:"openmind-om0",choices:[{message:{content:plan
   ?JSON.stringify({intent:"research-topic",nodes:[{id:"search-notes",capability:"search-local-notes",agentKey:"knowledge-agent",dependsOn:[],requiresApproval:false}]})
   :"Xin chào, tôi là OpenMind."},finish_reason:"stop"}]})};
 };
 assert.equal(resolveOpenMindRuntimeConfig({}).model,"openmind-om0");
 assert.equal(resolveOpenMindRuntimeConfig({}).baseURL,"http://127.0.0.1:8765/v1");
 assert.equal(resolveOpenMindRuntimeConfig({}).backend,"openmind-native-local");
 assert.throws(()=>resolveOpenMindRuntimeConfig({OPENMIND_BASE_URL:"https://api.example.com/v1"}),/remote model APIs are disabled/);
 assert.throws(()=>resolveOpenMindRuntimeConfig({OPENMIND_API_KEY:"external-key"}),/third-party model API credentials/);
 assert.throws(()=>resolveOpenMindRuntimeConfig({OPENMIND_BASE_URL:"http://om0-model:8765/v1"}),/OPENMIND_MODEL_SERVER_TOKEN/);
 assert.equal(resolveOpenMindRuntimeConfig({OPENMIND_BASE_URL:"http://om0-model:8765/v1",OPENMIND_MODEL_SERVER_TOKEN:"internal-secret"}).apiKey,"internal-secret");
 const runtime=await createOpenMindRuntime({model:"openmind-om0",fetchImpl,registry,core});
 const chat=await runtime.conversation.reply({sessionId:"test",message:"Xin chào"});
 assert.equal(chat.ok,true);assert.equal(chat.message,"Xin chào, tôi là OpenMind.");
 const draft=await runtime.master.plan({intent:"research-topic",text:"Tìm ghi chú"});
 assert.equal(draft.ok,true);assert.equal(draft.plan.nodes[0].agentKey,"knowledge-agent");
 assert.equal(seen.length,2);assert.equal(seen[1].response_format.type,"json_object");
 let help="";const result=await runOpenMindCLI(["help"],{output:{write:s=>{help+=s;}}});
 assert.equal(result.ok,true);assert.match(help,/ai:chat/);
});


test("OpenAI-compatible provider honors validated per-request token and temperature bounds", async () => {
  let payload;
  const provider = createOpenAICompatibleProvider({
    model: "local-model",
    fetchImpl: async (_url, options) => {
      payload = JSON.parse(options.body);
      return {ok:true,status:200,json:async()=>({model:"local-model",choices:[{message:{content:"ok"},finish_reason:"stop"}]})};
    }
  });
  await provider.invoke({
    model:"local-model",
    request:{messages:[{role:"user",content:"hello"}],max_tokens:64,temperature:0.4}
  });
  assert.equal(payload.max_tokens,64);
  assert.equal(payload.temperature,0.4);
  await assert.rejects(provider.invoke({
    model:"local-model",request:{messages:[{role:"user",content:"hello"}],max_tokens:0}
  }),error=>error.code==="INVALID_MAX_TOKENS");
  await assert.rejects(provider.invoke({
    model:"local-model",request:{messages:[{role:"user",content:"hello"}],temperature:3}
  }),error=>error.code==="INVALID_TEMPERATURE");
});
