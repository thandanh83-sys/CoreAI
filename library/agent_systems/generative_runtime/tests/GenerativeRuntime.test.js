import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import { OpenMindGenerativeRuntime, createOpenMindGenerativeRuntime } from "../index.js";

function makeCatalogs() {
  return {
    index: {
      runtime_components: [
        { id: "local-knowledge-agent", name: "Local Knowledge Agent", type: "agent", category: "agent_systems", enabled: true, capabilities: ["search-local-knowledge"] }
      ],
      master_profiles: [{ id: "openmind-master" }],
      core_profiles: [{ id: "openmind-core" }]
    },
    botRegistry: {
      bots: [{
        id: "study-tutor",
        name: "Study Tutor",
        domain: "Toán, Lý, Hóa, Văn và Anh",
        mission: "Giải thích bài học và kiểm tra lời giải.",
        roles: ["subject_solver", "step_explainer"],
        workflow: ["classify_subject", "solve_or_explain"],
        native_composition: {
          status: "NATIVE_BLUEPRINT_ONLY_NOT_RUNTIME",
          component_ids: ["local-knowledge-agent", "missing-math-solver"],
          registered_agent_ids: ["local-knowledge-agent"],
          capability_gaps: ["Không có bộ giải toán chuyên biệt."]
        }
      }]
    },
    proxyTypes: {
      modules: [{
        id: "llm-inference-proxy",
        category: "AI Model Inference & Routing",
        purpose: "llm inference gateway",
        integration_status: "COREAI_SUPPORT_CAPABILITY_ONLY",
        risk_level: "low",
        existing_coreai_components: ["model-provider-router"]
      }]
    },
    platforms: {
      modules: [{
        id: "ollama",
        canonical_name: "Ollama",
        platform_kind: "local inference runtime",
        lifecycle_review: "NOT_REVIEWED_IN_THIS_PASS",
        coreai_related_components: ["model-provider-router"]
      }]
    },
    metadataFields: {
      fields: [{ key: "ai.hub.id", type: "string", classification: "internal", description: "Hub identifier." }]
    },
    integratedEcosystem: {
      catalogs: [{ id: "platforms", title: "AI Platform Ecosystem", activation_state: "REFERENCE_ONLY" }]
    },
    expandedCapabilities: {
      capabilities: [{ id: "vision-perception", name: "Vision perception", status: "NOT_IMPLEMENTED", operations: ["OCR", "image understanding"] }]
    },
    futureAgentRoles: {
      roles: [{ id: "task-decomposer-agent", name: "Task Decomposer Agent", description_vi: "Chia mục tiêu thành tác vụ.", implementation_status: "PROPOSED_ROLE_NOT_IMPLEMENTED" }]
    },
    repositories: [{
      id: "sample-source",
      repository: "sample/source",
      function: "Research reference",
      status: "IMPORTED_PARTIAL",
      license: "license-review-required",
      source_path: "sources/sample-source/"
    }],
    agentsCatalog: {
      agents: [{
        id: "local-knowledge-agent",
        key: "local-knowledge",
        name: "Local Knowledge Agent",
        status: "LOCAL_ONLY_DETERMINISTIC_RETRIEVAL",
        intents: ["search-local-knowledge"]
      }]
    },
    historicalModules: {
      modules: [{
        id: "old-provider-wrapper",
        name: "Historical Provider Wrapper",
        primary_category: "data_and_model_adapters",
        status: "REVIEWED_SOURCE_ONLY",
        library_path: "library/old-provider/",
        source_paths: ["sources/old-provider/index.js"]
      }]
    },
    categories: {
      categories: [{
        id: "agent_systems",
        purpose: "Agent registry and orchestration",
        path: "library/agent_systems/"
      }]
    },
    index: {
      runtime_components: [
        { id: "local-knowledge-agent", name: "Local Knowledge Agent", type: "agent", category: "agent_systems", enabled: true, capabilities: ["search-local-knowledge"] }
      ],
      master_profiles: [{ id: "openmind-primary" }],
      core_profiles: [{ id: "openmind-core" }],
      models: [{ id: "openmind-om0", name: "OpenMind OM-0", status: "TRAINING_SCAFFOLD", capabilities: ["local-text-generation"] }],
      teacher_models: [{ id: "qwen3-0.6b", name: "Qwen3-0.6B", provider: "ollama-local", model_tag: "qwen3:0.6b", parameters: "0.6B", weight_license: "Apache-2.0" }]
    }
  };
}

function makeRuntime({ conversation = null, masterCouncil = null, eventBus = null, mediaRouter = null, hostAgent = null, auditLogger = null, verifyPlanApproval = null, platformProfiler = null, ingressSecurityProxy = null, core = null, botRuntime = null } = {}) {
  if (masterCouncil) {
    masterCouncil.id = "openmind-master";
    masterCouncil.singleIntelligenceCore = true;
  }
  const component = {
    id: "local-knowledge-agent",
    type: "agent",
    enabled: true,
    manifest: { agent_key: "local-knowledge" }
  };
  const componentRegistry = {
    get(id) { return id === component.id ? component : null; },
    list() { return [component]; }
  };
  const registry = {
    getAllAgentKeys() { return ["local-knowledge"]; },
    listCapabilities() {
      return [{
        capability: "search-local-knowledge",
        agentKey: "local-knowledge",
        componentId: "local-knowledge-agent",
        agentName: "Local Knowledge Agent",
        category: "agent_systems"
      }];
    },
    async dispatch() {
      return { answer: "Grounded local result", matches: [] };
    },
    detectIntent() { return null; }
  };
  return new OpenMindGenerativeRuntime({
    catalogs: makeCatalogs(),
    registry,
    componentRegistry,
    core,
    botRuntime,
    conversation,
    masterCouncil,
    eventBus,
    mediaRouter,
    hostAgent,
    auditLogger,
    verifyPlanApproval,
    platformProfiler,
    ingressSecurityProxy
  });
}

test("native generative runtime rejects legacy model URLs and API keys before initialization", async () => {
  await assert.rejects(
    createOpenMindGenerativeRuntime({ catalogs: makeCatalogs(), knowledge: {}, openAICompatible: { baseURL: "https://api.example.test/v1" } }),
    /OpenAI-compatible HTTP inference is disabled/
  );
  await assert.rejects(
    createOpenMindGenerativeRuntime({ catalogs: makeCatalogs(), knowledge: {},
      environment: { OPENMIND_API_KEY: "secret" }
    }),
    /External or HTTP model configuration is disabled/
  );
  await assert.rejects(
    createOpenMindGenerativeRuntime({ catalogs: makeCatalogs(), knowledge: {},
      environment: { OPENMIND_BASE_URL: "http://127.0.0.1:8765/v1" }
    }),
    /External or HTTP model configuration is disabled/
  );
});

test("factory rejects unverified injected inference and orchestration adapters", async () => {
  const catalogs = makeCatalogs();
  const knowledge = {};
  const externalCouncil = { async plan() {}, async run() {} };
  const externalConversation = { async reply() {} };
  await assert.rejects(
    createOpenMindGenerativeRuntime({ catalogs, knowledge, masterCouncil: externalCouncil }),
    /SINGLE_INTELLIGENCE_ONLY|Injecting a Master Council/
  );
  await assert.rejects(
    createOpenMindGenerativeRuntime({ catalogs, knowledge, conversation: externalConversation }),
    /must explicitly declare localOnly=true and transport=native-stdio/
  );
  await assert.rejects(
    createOpenMindGenerativeRuntime({
      catalogs,
      knowledge,
      modelProviderRouter: { list: () => [{ localOnly: false, transport: "https", models: ["remote-model"] }] }
    }),
    /single-intelligence runtime requires exactly one local native-stdio provider/
  );
});

test("unified search preserves the distinction between support and deployed proxy", () => {
  const runtime = makeRuntime();
  const result = runtime.search("llm inference proxy");
  assert.equal(result[0].id, "llm-inference-proxy");
  assert.equal(result[0].status, "COREAI_SUPPORT_CAPABILITY_ONLY");
  assert.equal(result[0].available, false);
});

test("bot status resolves only declared and actually loaded agent components", () => {
  const runtime = makeRuntime();
  const bot = runtime.getBotStatus("study-tutor");
  assert.equal(bot.status, "BLUEPRINT_ONLY_NOT_RUNTIME");
  assert.equal(bot.entityType, "bot_blueprint");
  assert.equal(bot.available, false);
  assert.equal(bot.executionEnabled, false);
  assert.deepEqual(bot.loadedComponents, ["local-knowledge-agent"]);
  assert.deepEqual(bot.activeCapabilities, []);
  assert.deepEqual(bot.missingComponents, ["missing-math-solver"]);
  assert.equal(bot.canExecutePlan, false);
  assert.equal(bot.canExecuteTask, false);
});

test("catalog summary covers bot, platform, proxy and metadata inventories", () => {
  const runtime = makeRuntime();
  const summary = runtime.getCatalogSummary();
  assert.equal(summary.bots.total, 1);
  assert.equal(summary.bots.ready, 0);
  assert.equal(summary.bots.partiallyAvailable, 0);
  assert.equal(summary.bots.blueprintOnly, 1);
  assert.equal(summary.proxies.total, 1);
  assert.equal(summary.platforms.total, 1);
  assert.equal(summary.metadataFields, 1);
  assert.equal(summary.expandedCapabilities, 1);
  assert.equal(summary.futureAgentRoles, 1);
  assert.equal(summary.sourceRepositories, 1);
  assert.equal(summary.historicalModules, 1);
  assert.equal(summary.nativeAgentProfiles, 1);
  assert.equal(summary.modelProfiles, 2);
  assert.equal(summary.libraryCategories, 1);
});

test("Master and Core profiles are both searchable", () => {
  const runtime = makeRuntime();
  const master = runtime.search("openmind master", { kinds: ["master_profile"] });
  const core = runtime.search("openmind core", { kinds: ["core_profile"] });
  assert.equal(master[0].id, "openmind-master");
  assert.equal(core[0].id, "openmind-core");
  assert.equal(core[0].status, "CORE_ROUTING_PROFILE");
});

test("explicit bot selection is rejected and normal text still uses the shared conversation", async () => {
  let received = null;
  const conversation = {
    async reply(request) {
      received = request;
      return { ok: true, status: "completed", message: "Đây là câu trả lời thử nghiệm." };
    }
  };
  const runtime = makeRuntime({ conversation });
  const rejected = await runtime.reply({
    sessionId: "session-1",
    message: "Tôi cần học toán với Study Tutor.",
    botId: "study-tutor"
  });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.code, "SINGLE_INTELLIGENCE_ONLY");
  assert.equal(received, null);
  const result = await runtime.reply({
    sessionId: "session-2",
    message: "Tôi cần học toán."
  });
  assert.equal(result.ok, true);
  assert.match(received.systemPrompt, /Runtime catalog context/);
  assert.match(received.systemPrompt, /OPENMIND PRIMARY GENERAL-AGENT COMPETENCY STANDARD/);
});

test("planning rejects bot routing and keeps one canonical planner", async () => {
  let planCalls = 0;
  const masterCouncil = {
    async plan() { planCalls += 1; return { ok: true, status: "planned_not_started", plan: { nodes: [] } }; },
    async run() { return { ok: false, status: "approval_required" }; }
  };
  const runtime = makeRuntime({ masterCouncil });
  const result = await runtime.plan("Hãy giúp tôi học toán.", { botId: "study-tutor" });
  assert.equal(result.ok, false);
  assert.equal(result.code, "SINGLE_INTELLIGENCE_ONLY");
  assert.equal(planCalls, 0);
});

test("runtime status distinguishes configured providers from proven connectivity", () => {
  const runtime = makeRuntime();
  const status = runtime.getStatus();
  assert.equal(status.generationConfigured, false);
  assert.equal(status.providerConfigured, false);
  assert.equal(status.providerConnectivity, "NOT_PROBED");
});

test("model, teacher and historical module references remain non-executable", () => {
  const runtime = makeRuntime();
  const teacher = runtime.search("qwen3 0.6b", { kinds: ["teacher_model_reference"] });
  const historical = runtime.search("old provider wrapper", { kinds: ["historical_module_reference"] });
  assert.equal(teacher[0].available, false);
  assert.equal(teacher[0].status, "LOCAL_TEACHER_REFERENCE_NOT_INSTALLED");
  assert.equal(historical[0].available, false);
  assert.equal(historical[0].status, "REVIEWED_SOURCE_ONLY");
});

test("reply and plan fail truthfully when generation services are absent", async () => {
  const runtime = makeRuntime();
  assert.equal((await runtime.reply({ sessionId: "s", message: "Xin chào" })).code, "GENERATIVE_CONVERSATION_UNAVAILABLE");
  assert.equal((await runtime.plan("Lập kế hoạch")).code, "OPENMIND_MASTER_UNAVAILABLE");
});

test("reply detects input language and carries an explicit output-language contract", async()=>{
 let received=null;
 const conversation={async reply(request){received=request;return {ok:true,status:"completed",message:"Bonjour."};}};
 const runtime=makeRuntime({conversation});
 const result=await runtime.reply({sessionId:"lang-1",message:"Hello, how are you?",outputLanguage:"fr"});
 assert.equal(received.inputLanguage.language,"en");
 assert.equal(received.outputLanguage,"fr");
 assert.match(received.systemPrompt,/Respond using the language identified by BCP-47 tag fr/);
 assert.equal(result.language.input.language,"en");
 assert.equal(result.language.requestedOutput,"fr");
 assert.equal(result.output.answer,"Bonjour.");
 assert.equal(result.output.inputLanguage,"en");
 assert.equal(result.output.outputLanguage,"fr");
});
test("automatic output language follows the detected input language", async()=>{
 let received=null;
 const conversation={async reply(request){received=request;return {ok:true,status:"completed",message:"Xin chào."};}};
 const runtime=makeRuntime({conversation});
 const result=await runtime.reply({sessionId:"lang-2",message:"Xin chào, bạn khỏe không?"});
 assert.equal(received.outputLanguage,"auto");
 assert.match(received.systemPrompt,/mirror the user's latest message/);
 assert.equal(result.language.input.language,"vi");
 assert.equal(result.language.requestedOutput,"match-input");
 assert.equal(result.output.answer,"Xin chào.");
 assert.equal(result.output.inputLanguage,"vi");
 assert.equal(result.output.outputLanguage,"vi");
});


test("explicit task-bot requests are disabled by the single-intelligence runtime", async () => {
  const runtime = makeRuntime();
  const result = await runtime.reply({
    sessionId: "bot-session",
    message: "Giải thích định luật Newton",
    botId: "study-tutor"
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, "SINGLE_INTELLIGENCE_ONLY");
});

test("task-bot identities are never registered on the shared identity bus", () => {
  const participants = new Map();
  const bus = {
    listParticipants: () => [...participants.values()].map(item => ({ id: item.id })),
    register: record => { participants.set(record.id, record); return { id: record.id }; }
  };
  const identities = {
    loaded: true,
    fileIdForPath: path => path === "library/agent_systems/unified_bot_runtime/index.js" ? "om-file:" + path : null
  };
  const services = new Map([["identityMessageBus", bus], ["fileIdentityRegistry", identities]]);
  const core = { getService: id => services.get(id) || null, registerService: (id, value) => services.set(id, value) };
  const runtime = makeRuntime({ core });
  assert.equal(runtime.botMessageRegistrationReport.status, "disabled_single_intelligence");
  assert.deepEqual(runtime.botMessageRegistrationReport.registered, []);
  assert.equal(participants.size, 0);
  assert.throws(
    () => makeRuntime({ core, botRuntime: { async run() { return { ok: true }; } } }),
    error => error?.code === "SINGLE_INTELLIGENCE_ONLY"
  );
});

test("single-intelligence runtime disables bots and delegates planning to one Master", async () => {
  const runtime = makeRuntime();
  const status = runtime.getStatus();
  assert.equal(status.botRuntime.total, 9);
  assert.equal(status.botRuntime.ready, 0);
  assert.equal(status.botRuntime.status, "FROZEN_REFERENCE_ONLY");
  for (const result of await Promise.all([
    runtime.runBot({ text: "Tạo dàn ý" }, { botId: "study-tutor" }),
    runtime.collaborateBots({}),
    runtime.runProject({}),
    runtime.runIndependent([]),
    runtime.sendMasterMessage("secondary-master", {})
  ])) {
    assert.equal(result.ok, false);
    assert.equal(result.code, "SINGLE_INTELLIGENCE_ONLY");
  }
  let planned = null;
  runtime.masterCouncil = {
    id: "openmind-master",
    singleIntelligenceCore: true,
    async plan(goal, options) { planned = { goal, options }; return { ok: true, status: "planned_not_started" }; },
    async run() { return { ok: true }; }
  };
  const result = await runtime.planCollaboratively("one shared plan");
  assert.equal(result.ok, true);
  assert.equal(planned.goal.text.startsWith("one shared plan"), true);
  assert.deepEqual(planned.options, {});
});

test("platform ingress authenticates the actor before dispatching generation", async () => {
  let calls = 0;
  const events = [];
  const runtime = makeRuntime({
    conversation: {
      async reply() {
        calls += 1;
        return { ok: true, status: "completed", message: "Đã xử lý yêu cầu." };
      }
    },
    eventBus: {
      publish(name, metadata) { events.push({ name, metadata }); return { delivered: 0, errors: [] }; }
    }
  });
  const envelope = {
    schemaVersion: "1.0",
    requestId: "request-0001",
    source: "cli",
    createdAt: new Date().toISOString(),
    actor: { type: "user", id: "user-1" },
    session: { sessionId: "session-0001" },
    task: { mode: "sync", description: "Trả lời lời chào", intent: "generative.reply" },
    input: { parts: [{ type: "text", text: "Xin chào" }] }
  };
  const result = await runtime.handlePlatformRequest(envelope, {
    principal: { type: "user", id: "user-1", scopeId: "user-1" }
  });
  assert.equal(result.ok, true);
  assert.equal(result.requestId, "request-0001");
  assert.equal(calls, 1);
  assert.deepEqual(events.map(event => event.name), [
    "openmind.request.started",
    "openmind.request.completed"
  ]);
  assert.equal("message" in events[0].metadata, false);
});

test("platform ingress rejects an actor that does not match the trusted principal", async () => {
  let calls = 0;
  const runtime = makeRuntime({
    conversation: {
      async reply() { calls += 1; return { ok: true, message: "unexpected" }; }
    }
  });
  const envelope = {
    schemaVersion: "1.0",
    requestId: "request-0002",
    source: "web",
    createdAt: new Date().toISOString(),
    actor: { type: "user", id: "spoofed-user" },
    task: { mode: "sync", description: "Không được chạy", intent: "generative.reply" },
    input: { parts: [{ type: "text", text: "Xin chào" }] }
  };
  const result = await runtime.handlePlatformRequest(envelope, {
    principal: { type: "user", id: "trusted-user", scopeId: "trusted-user" }
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, "ACTOR_MISMATCH");
  assert.equal(calls, 0);
});

test("platform ingress refuses media until a modality adapter is explicitly connected", async () => {
  const runtime = makeRuntime();
  const envelope = {
    schemaVersion: "1.0",
    requestId: "request-0003",
    source: "web",
    createdAt: new Date().toISOString(),
    actor: { type: "user", id: "user-1" },
    task: { mode: "sync", description: "Phân tích hình ảnh", intent: "generative.reply" },
    input: { parts: [{ type: "asset_ref", assetId: "asset-1", mediaType: "image" }] }
  };
  const result = await runtime.handlePlatformRequest(envelope, {
    principal: { type: "user", id: "user-1", scopeId: "user-1" }
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, "MODALITY_ADAPTER_UNAVAILABLE");
});

test("media adapter injection is rejected while audio is frozen", () => {
  assert.throws(
    () => makeRuntime({
      mediaRouter: { async processAssetPart() { return { ok: true, text: "unsupported" }; } }
    }),
    error => error?.code === "MEDIA_CAPABILITIES_FROZEN"
  );
});

test("audio output cannot be enabled by injecting a synthesis adapter", () => {
  assert.throws(
    () => makeRuntime({
      mediaRouter: { async processAssetPart() { return { ok: true, text: "unsupported" }; } }
    }),
    error => error?.code === "MEDIA_CAPABILITIES_FROZEN"
  );
});

test("platform conversation sessions are isolated by authenticated principal", async () => {
  const sessionIds = [];
  const runtime = makeRuntime({
    conversation: {
      async reply(request) {
        sessionIds.push(request.sessionId);
        return { ok: true, status: "completed", message: "Đã trả lời." };
      }
    }
  });
  const makeEnvelope = (id) => ({
    schemaVersion: "1.0",
    requestId: "request-" + id + "-0001",
    source: "cli",
    createdAt: new Date().toISOString(),
    actor: { type: "user", id },
    session: { sessionId: "shared-session" },
    task: { mode: "sync", description: "Trả lời", intent: "generative.reply" },
    input: { parts: [{ type: "text", text: "Xin chào" }] }
  });
  for (const id of ["user-a", "user-b"]) {
    const result = await runtime.handlePlatformRequest(makeEnvelope(id), {
      principal: { type: "user", id, scopeId: id }
    });
    assert.equal(result.ok, true);
  }
  assert.equal(sessionIds.length, 2);
  assert.notEqual(sessionIds[0], sessionIds[1]);
});

test("platform ingress rejects asynchronous dispatch until a queue adapter exists", async () => {
  const runtime = makeRuntime();
  const envelope = {
    schemaVersion: "1.0",
    requestId: "request-async-0001",
    source: "cli",
    createdAt: new Date().toISOString(),
    actor: { type: "user", id: "user-1" },
    task: { mode: "async", description: "Tác vụ nền", intent: "generative.reply" },
    input: { parts: [{ type: "text", text: "Xin chào" }] }
  };
  const result = await runtime.handlePlatformRequest(envelope, {
    principal: { type: "user", id: "user-1", scopeId: "user-1" }
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, "ASYNC_DISPATCH_ADAPTER_REQUIRED");
});


test("factory composes the real catalog with injected generation and governance services", async () => {
  const registry = {
    listCapabilities() { return []; },
    getAllAgentKeys() { return []; },
    getAgent() { return null; },
    async dispatch() { throw new Error("No live capability is registered in this isolated factory test."); }
  };
  const componentRegistry = {
    get() { return null; },
    list() { return []; }
  };
  const services = new Map();
  const core = {
    getService(name) { return services.get(name) || null; },
    registerService(name,service,{replace=false}={}) {
      if (services.has(name) && !replace) throw new Error("Shared service already exists: " + name);
      services.set(name,service);
      return this;
    },
    createRunContext(options = {}) { return { ...options, core: this }; }
  };
  const conversation = {
    localOnly: true,
    transport: "native-stdio",
    async reply() {
      return { ok: true, status: "completed", message: "Factory composition verified." };
    }
  };
  const masterCouncil = {
    localOnly: true,
    transport: "native-stdio",
    async plan() { return { ok: true, status: "planned_not_started", plan: { nodes: [] } }; },
    async run() { return { ok: false, status: "approval_required" }; },
    listMasters() { return [{ id: "test-primary", role: "primary" }]; }
  };
  const knowledge = {
    getStatus() { return { ready: true, source: "injected-test-fixture" }; },
    buildContext() { return { results: [] }; }
  };

  const runtime = await createOpenMindGenerativeRuntime({
    registry,
    componentRegistry,
    core,
    masterCouncil,
    conversation,
    knowledge,
    useEnvironmentProvider: false
  });
  const status = runtime.getStatus();

  assert.equal(status.runtime, "openmind-generative-runtime");
  assert.equal(status.system, "openmind-generative-ai");
  assert.equal(status.generationConfigured, true);
  assert.equal(status.masterCouncilAvailable, true);
  assert.equal(status.catalog.runtimeComponents, 69);
  assert.equal(status.catalog.bots.total, 9);
  assert.equal(status.networkProxy.available, false);
  assert.equal(status.providerConnectivity, "NOT_PROBED");
  assert.ok(runtime.intelligenceNetwork);
  assert.equal(runtime.intelligenceNetwork.summary().byType.bot, 9);
  // Includes OM-0 plus the separately catalogued, disabled Hybrid MoE training scaffold.
  assert.equal(runtime.intelligenceNetwork.summary().byType.generative_model, 2);
  assert.equal(core.getService("openmind.intelligenceNetwork"), runtime.intelligenceNetwork);
  assert.ok(runtime.intelligenceNetwork.get("bot:study-tutor"));

  const result = await runtime.reply({
    sessionId: "factory-test-session",
    message: "Kiểm tra runtime hợp nhất."
  });
  assert.equal(result.ok, true);
  assert.equal(result.output.answer, "Factory composition verified.");
});


test("exposes one generative AI entrypoint with the five unified responsibility layers", () => {
  const runtime = makeRuntime();
  const status = runtime.getStatus();
  assert.equal(status.runtime, "openmind-generative-runtime");
  assert.equal(status.system, "openmind-generative-ai");
  assert.equal(status.entrypoint, "OpenMindGenerativeRuntime");
  assert.deepEqual(status.architecture.layers.map(layer => layer.id), [
    "request-security",
    "orchestration",
    "intelligence-collaboration",
    "governance-execution",
    "output-audit"
  ]);
  assert.equal(status.architecture.crossCutting.executionBoundary, "HostAgent");
});

test("handle() is the single request API and preserves trusted-principal validation", async () => {
  let calls = 0;
  const runtime = makeRuntime({
    conversation: {
      async reply() {
        calls += 1;
        return {ok: true, status: "completed", message: "OpenMind đã sẵn sàng."};
      }
    }
  });
  const envelope = {
    schemaVersion: "1.0",
    requestId: "unified-entry-0001",
    source: "cli",
    createdAt: new Date().toISOString(),
    actor: {type: "user", id: "user-1"},
    task: {mode: "sync", description: "Chào hỏi", intent: "generative.reply"},
    input: {parts: [{type: "text", text: "Xin chào"}]}
  };
  const result = await runtime.handle(envelope, {
    principal: {type: "user", id: "user-1", scopeId: "user-1"}
  });
  assert.equal(result.ok, true);
  assert.equal(result.requestId, "unified-entry-0001");
  assert.equal(calls, 1);
});

test("generate() delegates to the canonical conversation pipeline", async () => {
  const runtime = makeRuntime({
    conversation: {
      async reply() {
        return {ok: true, status: "completed", message: "Generated response."};
      }
    }
  });
  const result = await runtime.generate({
    sessionId: "unified-generate-session",
    message: "Generate a short response."
  });
  assert.equal(result.ok, true);
  assert.equal(result.output.answer, "Generated response.");
});


test("unified request pipeline returns a plan proposal without invoking HostAgent", async () => {
  const proposedPlan = {nodes: [{id: "read-source", capability: "read-source", dependsOn: []}]};
  const masterCouncil = {
    async plan() {return {ok: true, status: "planned_not_started", plan: proposedPlan};},
    async run() {throw new Error("planning must not execute");}
  };
  let executed = false;
  const runtime = makeRuntime({
    masterCouncil,
    hostAgent: {async run() {return {ok: false};}, async runApprovedPlan() {executed = true; return {ok: true};}}
  });
  const envelope = {
    schemaVersion: "1.0", requestId: "unified-plan-1", source: "web",
    createdAt: new Date().toISOString(),
    actor: {type: "user", id: "user-1"},
    task: {mode: "sync", description: "Lập kế hoạch", intent: "generative.plan"},
    input: {parts: [{type: "text", text: "Lập kế hoạch đọc nguồn"}]}
  };
  const result = await runtime.handle(envelope, {principal: {type: "user", id: "user-1"}});
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.deepEqual(result.output.plan.nodes, proposedPlan.nodes);
  assert.equal(result.output.planRequestId, "unified-plan-1");
  assert.equal(result.output.planDigest.length, 64);
  assert.equal(result.output.goalDigest.length, 64);
  assert.equal(result.execution.status, "not_required");
  assert.equal(executed, false);
});

test("unified execute requires verified approval, audit and exact-plan HostAgent mediation", async () => {
  const proposedPlan = {nodes: [{id: "read-source", capability: "read-source", dependsOn: []}]};
  const planDigest = createHash("sha256").update(JSON.stringify(proposedPlan)).digest("hex");
  const planRequestId = "prior-plan-req-1";
  const goalDigest = "b".repeat(64);
  const masterCouncil = {
    async plan() {throw new Error("execute must consume the previously approved plan, not create a new one");},
    async run() {throw new Error("unified execute must not re-plan through MasterCouncil.run");}
  };
  let approvedPlan = null;
  let approvalInput = null;
  const auditEvents = [];
  const runtime = makeRuntime({
    masterCouncil,
    hostAgent: {async run() {return {ok: false};}, verifyApprovedPlan() {return true;}, async runApprovedPlan(approved, options) {
      approvedPlan = {approved, options};
      return {ok: true, status: "completed", runId: "host-run-1"};
    }},
    auditLogger: {async record(event) {auditEvents.push(event);}},
    verifyPlanApproval: async input => {
      approvalInput = input;
      return {verified: true, approvalId: "approval-ref-1"};
    }
  });
  const envelope = {
    schemaVersion: "1.0", requestId: "unified-execute-1", source: "web",
    createdAt: new Date().toISOString(),
    actor: {type: "user", id: "user-1"},
    task: {mode: "sync", description: "Thực thi kế hoạch đã phê duyệt", intent: "generative.execute"},
    context: {hints: {approvedPlan: {plan: proposedPlan, planDigest, planRequestId, goalDigest}}},
    input: {parts: [{type: "text", text: "Thực thi kế hoạch đã phê duyệt"}]}
  };
  assert.equal(typeof runtime.verifyPlanApproval, "function");
  assert.equal(typeof runtime.hostAgent.verifyApprovedPlan, "function");
  const result = await runtime.handle(envelope, {
    principal: {type: "user", id: "user-1"},
    planApproval: {opaque: "host-issued"}
  });
  assert.deepEqual(approvalInput?.approval, {opaque: "host-issued"});
  assert.equal(approvalInput?.planDigest?.length, 64);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(approvalInput.approval.opaque, "host-issued");
  assert.equal(approvalInput.planDigest, planDigest);
  assert.equal(approvalInput.planRequestId, planRequestId);
  assert.equal(approvalInput.goalDigest, goalDigest);
  assert.equal(approvedPlan.approved.planDigest, planDigest);
  assert.equal(approvedPlan.approved.planRequestId, planRequestId);
  assert.equal(approvedPlan.approved.governanceDecision.approvalId, "approval-ref-1");
  assert.equal(approvedPlan.approved.governanceDecision.planRequestId, planRequestId);
  assert.equal(approvedPlan.options.principal.id, "user-1");
  assert.equal(auditEvents.some(event => event.decision === "allowed"), true);
  assert.equal(result.output.runId, "host-run-1");
});

test("unified execute denies invalid approval before HostAgent", async () => {
  const masterCouncil = {
    async plan() {return {ok: true, plan: {nodes: [{id: "read-source", capability: "read-source"}]}};},
    async run() {throw new Error("must not run");}
  };
  let executed = false;
  const runtime = makeRuntime({
    masterCouncil,
    hostAgent: {async run() {return {ok: false};}, verifyApprovedPlan() {return true;}, async runApprovedPlan() {executed = true; return {ok: true};}},
    auditLogger: {async record() {}},
    verifyPlanApproval: async () => false
  });
  const envelope = {
    schemaVersion: "1.0", requestId: "unified-execute-denied", source: "web",
    createdAt: new Date().toISOString(),
    actor: {type: "user", id: "user-1"},
    task: {mode: "sync", description: "Thực thi", intent: "generative.execute"},
    context: {hints: {approvedPlan: {
      plan: {nodes: [{id: "read-source", capability: "read-source"}]},
      planDigest: createHash("sha256").update(JSON.stringify({nodes: [{id: "read-source", capability: "read-source"}]})).digest("hex"),
      planRequestId: "prior-plan-denied",
      goalDigest: "c".repeat(64)
    }}},
    input: {parts: [{type: "text", text: "Thực hiện thao tác"}]}
  };
  const result = await runtime.handle(envelope, {principal: {type: "user", id: "user-1"}, planApproval: {bad: true}});
  assert.equal(result.code, "PLAN_APPROVAL_NOT_VERIFIED");
  assert.equal(executed, false);
});


test("unified execute rejects a missing approved plan reference before approval verification", async () => {
  let verified = false;
  let executed = false;
  const runtime = makeRuntime({
    hostAgent: {async run() {return {ok: false};}, verifyApprovedPlan() {return true;}, async runApprovedPlan() {executed = true; return {ok: true};}},
    verifyPlanApproval: async () => {verified = true; return {verified: true, approvalId: "approval-1"};},
    auditLogger: {async record() {}}
  });
  const envelope = {
    schemaVersion: "1.0", requestId: "execute-without-plan", source: "web",
    createdAt: new Date().toISOString(),
    actor: {type: "user", id: "user-1"},
    task: {mode: "sync", description: "Execute", intent: "generative.execute"},
    input: {parts: [{type: "text", text: "Execute"}]}
  };
  const result = await runtime.handle(envelope, {principal: {type: "user", id: "user-1"}});
  assert.equal(result.code, "APPROVED_PLAN_REQUIRED");
  assert.equal(verified, false);
  assert.equal(executed, false);
});


test("unified execute rejects a modified plan whose digest no longer matches", async () => {
  let verified = false;
  let executed = false;
  const changedPlan = {nodes: [{id: "changed-step", capability: "write-record"}]};
  const runtime = makeRuntime({
    hostAgent: {async run() {return {ok: false};}, verifyApprovedPlan() {return true;}, async runApprovedPlan() {executed = true; return {ok: true};}},
    verifyPlanApproval: async () => {verified = true; return {verified: true, approvalId: "approval-1"};},
    auditLogger: {async record() {}}
  });
  const envelope = {
    schemaVersion: "1.0", requestId: "execute-modified-plan", source: "web",
    createdAt: new Date().toISOString(),
    actor: {type: "user", id: "user-1"},
    task: {mode: "sync", description: "Execute", intent: "generative.execute"},
    context: {hints: {approvedPlan: {
      plan: changedPlan,
      planDigest: "d".repeat(64),
      planRequestId: "prior-plan-modified",
      goalDigest: "e".repeat(64)
    }}},
    input: {parts: [{type: "text", text: "Execute"}]}
  };
  const result = await runtime.handle(envelope, {principal: {type: "user", id: "user-1"}});
  assert.equal(result.code, "APPROVED_PLAN_DIGEST_MISMATCH");
  assert.equal(verified, false);
  assert.equal(executed, false);
});

test("readiness cannot activate frozen media, even when an adapter is supplied", async () => {
  const conversation = { async reply() { return { ok: true, status: "completed", message: "ready" }; } };
  const runtime = makeRuntime({ conversation });
  const missing = await runtime.checkReadiness({
    probeProviders: false, requireAudit: false, requireExecutionHost: false, requireMultimodal: true
  });
  assert.equal(missing.ok, false);
  assert.equal(missing.checks.multimodal, false);
  assert.throws(
    () => makeRuntime({ conversation, mediaRouter: { async processAssetPart() { return { ok: true }; } } }),
    error => error?.code === "MEDIA_CAPABILITIES_FROZEN"
  );
});

test("readiness rejects audit adapters without a working health check", async () => {
  const conversation = {async reply() {return {ok: true, status: "completed", message: "ready"};}};
  const runtime = makeRuntime({conversation, auditLogger: {async record() {}}});
  const result = await runtime.checkReadiness({
    probeProviders: false, requireAudit: true, requireExecutionHost: false
  });
  assert.equal(result.ok, false);
  assert.equal(result.checks.auditIntegrity, false);
});

test("production readiness distinguishes local audit from shared distributed audit", async () => {
  const conversation = {async reply() {return {ok: true, status: "completed", message: "ready"};}};
  const auditLogger = {
    async record() {},
    async healthCheck() {return {ok: true, status: "ready"};}
  };
  const runtime = makeRuntime({conversation, auditLogger});
  const localReady = await runtime.checkReadiness({
    probeProviders: false, requireAudit: true, requireExecutionHost: false
  });
  const distributedReady = await runtime.checkReadiness({
    probeProviders: false, requireAudit: true, requireDistributedAudit: true, requireExecutionHost: false
  });
  assert.equal(localReady.ok, true);
  assert.equal(distributedReady.ok, false);
  assert.equal(distributedReady.checks.auditDistributed, false);
});


test("general-agent curriculum is injected into the only supported text reply path", async () => {
  const received = [];
  const conversation = {
    async reply(request) {
      received.push(request);
      return { ok: true, status: "completed", message: "Đã trả lời." };
    }
  };
  const runtime = makeRuntime({ conversation });
  const status = runtime.getStatus();
  assert.equal(status.generalAgentCompetency.agentId, "openmind-primary");
  assert.equal(status.generalAgentCompetency.competencyCount, 11);
  await runtime.reply({ sessionId: "general-1", message: "Tổng hợp thông tin và giải thích bằng tiếng Việt." });
  assert.match(received[0].systemPrompt, /OPENMIND PRIMARY GENERAL-AGENT COMPETENCY STANDARD/);
  assert.match(received[0].systemPrompt, /Năng lực đọc hiểu/);
  const botReply = await runtime.reply({
    sessionId: "bot-1", message: "Giải bài toán với Study Tutor.", botId: "study-tutor"
  });
  assert.equal(botReply.code, "SINGLE_INTELLIGENCE_ONLY");
  assert.equal(received.length, 1);
});

test("canonical generative runtime exposes and runs the native capability runtime", async () => {
  const runtime = makeRuntime();
  const status = runtime.getStatus();
  assert.equal(status.capabilityRuntime.total, 11);
  assert.equal(status.capabilityRuntime.available, 11);
  const result = await runtime.runCapabilities([
    { id: "language-check", capability: "language", input: { text: "Tiếng Việt là ngôn ngữ." } }
  ]);
  assert.equal(result.status, "completed");
  assert.equal(result.results[0].result.capability, "language");
  assert.equal(status.systemDeclaration.manifestId, "openmind-universal-system-manifest");
  assert.equal(status.systemDeclaration.byType.system, 1);
});
