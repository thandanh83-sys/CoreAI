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

test("legacy OpenAI-compatible model inference is disabled, including loopback HTTP", () => {
  assert.throws(
    () => createOpenAICompatibleProvider({
      id: "legacy-local", baseURL: "http://127.0.0.1:8765/v1", model: "openmind-om0"
    }),
    error => error.code === "HTTP_MODEL_INFERENCE_DISABLED"
  );
});

test("native OM-0 provider is local-only and reports a missing checkpoint without network fallback", async () => {
  const { createNativeOM0Provider } = await import("../native-om0-provider.js");
  let spawnCalls = 0;
  const provider = createNativeOM0Provider({
    checkpointPath: "/this/path/does/not/exist/openmind-om0.pt",
    spawnImpl: () => { spawnCalls += 1; throw new Error("spawn should not be reached"); }
  });
  const health = await provider.healthCheck();
  assert.equal(health.ok, false);
  assert.equal(health.code, "OM0_CHECKPOINT_NOT_FOUND");
  assert.equal(spawnCalls, 0);
  assert.equal(provider.localOnly, true);
  assert.equal(provider.transport, "native-stdio");
  await provider.close();
});

test("native runtime rejects API keys, all model URLs and remote model selections", async () => {
  const { resolveOpenMindRuntimeConfig, createOpenMindRuntime } = await import("../runtime.js");
  assert.equal(resolveOpenMindRuntimeConfig({}).model, "openmind-om0");
  assert.equal(resolveOpenMindRuntimeConfig({}).backend, "openmind-native-stdio");
  assert.equal(resolveOpenMindRuntimeConfig({}).networkAccess, false);
  assert.throws(() => resolveOpenMindRuntimeConfig({ OPENMIND_API_KEY: "secret" }), /External or HTTP model configuration is disabled/);
  assert.throws(() => resolveOpenMindRuntimeConfig({ OPENMIND_MODEL_SERVER_TOKEN: "secret" }), /External or HTTP model configuration is disabled/);
  assert.throws(() => resolveOpenMindRuntimeConfig({ OPENMIND_BASE_URL: "http://127.0.0.1:8765/v1" }), /External or HTTP model configuration is disabled/);
  assert.throws(() => resolveOpenMindRuntimeConfig({ OPENMIND_BASE_URL: "https://api.example.test/v1" }), /External or HTTP model configuration is disabled/);
  assert.throws(() => resolveOpenMindRuntimeConfig({ OPENMIND_HYBRID_MOE: "true" }), /Hybrid MoE HTTP inference is disabled/);
  assert.throws(() => resolveOpenMindRuntimeConfig({ OPENMIND_MODEL: "gpt-4.1" }), /Only the locally installed OpenMind OM-0 model/);
  await assert.rejects(createOpenMindRuntime({ baseURL: "http://127.0.0.1:8765/v1", registry: {}, core: {} }), /baseURL is disabled/);
  await assert.rejects(createOpenMindRuntime({ apiKey: "secret", registry: {}, core: {} }), /API credentials are not accepted/);
  await assert.rejects(createOpenMindRuntime({
    fetchImpl: async () => { throw new Error("network must never be called"); }, registry: {}, core: {}
  }), /Injected HTTP fetch transports are disabled/);
});

test("Anthropic provider and Hybrid MoE HTTP inference are disabled", async () => {
  const { createAnthropicMessagesProvider } = await import("../hybrid_solver_reviewer.js");
  const { createHybridMoEProvider } = await import("../hybrid-moe-provider.js");
  assert.throws(() => createAnthropicMessagesProvider(), error => error.code === "EXTERNAL_AI_PROVIDER_DISABLED");
  assert.throws(() => createHybridMoEProvider(), error => error.code === "HYBRID_MOE_HTTP_DISABLED");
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


test("OpenMind CLI help does not require a model server or network", async () => {
  const { runOpenMindCLI } = await import("../index.js");
  let help = "";
  const result = await runOpenMindCLI(["help"], { output: { write: value => { help += value; } } });
  assert.equal(result.ok, true);
  assert.match(help, /native local AI/);
  assert.match(help, /No model HTTP server/);
  assert.doesNotMatch(help, /OPENMIND_API_KEY|OPENMIND_BASE_URL|Ollama/);
});


test("canonical OM-0 router locks provider registration and removal", async () => {
  const router = new ModelProviderRouter({
    providers: [{
      id: "openmind-native-om0",
      operations: ["generate-text", "generate-plan"],
      capabilities: ["text-generation"],
      models: ["openmind-om0"],
      localOnly: true,
      transport: "native-stdio",
      invoke: async () => "local"
    }]
  });
  assert.equal(router.isLocked, false);
  assert.equal(router.lockToSingleNativeOM0(), router);
  assert.equal(router.isLocked, true);
  assert.throws(
    () => router.register({
      id: "second-model",
      operations: ["generate-text"],
      capabilities: ["text-generation"],
      models: ["other-model"],
      localOnly: true,
      transport: "native-stdio",
      invoke: async () => "blocked"
    }),
    error => error?.code === "MODEL_PROVIDER_ROUTER_LOCKED"
  );
  assert.throws(
    () => router.unregister("openmind-native-om0"),
    error => error?.code === "MODEL_PROVIDER_ROUTER_LOCKED"
  );
  assert.deepEqual(router.list({ enabledOnly: false }).map(item => item.id), ["openmind-native-om0"]);
});

test("canonical OM-0 lock rejects multi-provider and external routers", () => {
  const providers = [
    {
      id: "openmind-native-om0",
      operations: ["generate-text"],
      capabilities: ["text-generation"],
      models: ["openmind-om0"],
      localOnly: true,
      transport: "native-stdio",
      invoke: async () => "local"
    },
    {
      id: "external-model",
      operations: ["generate-text"],
      capabilities: ["text-generation"],
      models: ["external"],
      localOnly: false,
      transport: "https",
      invoke: async () => "remote"
    }
  ];
  const router = new ModelProviderRouter({ providers });
  assert.throws(() => router.lockToSingleNativeOM0(), /exactly one enabled native OM-0 provider/);
  assert.equal(router.isLocked, false);
});
