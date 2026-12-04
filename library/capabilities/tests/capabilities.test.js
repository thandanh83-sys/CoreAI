import test from "node:test";
import assert from "node:assert/strict";
import { resolve as resolvePath } from "node:path";
import { synthesizeEvidence } from "../synthesis/index.js";
import { buildExecutionPlan } from "../coordination/index.js";
import { InformationStore } from "../information_management/index.js";
import { analyzeCommunicationSignals } from "../psychological_understanding/index.js";
import { answerFromEvidence } from "../question_answering/index.js";
import { comprehendText } from "../reading_comprehension/index.js";
import { presentContent } from "../presentation/index.js";
import { ExpertRegistry } from "../../expert_systems/index.js";
import { createCapabilityRegistry } from "../index.js";
import { NonGenerativeAIRegistry } from "../../ai_systems/index.js";
import { attachIntelligenceArchitecture, classifyIntelligenceEntity } from "../../intelligence_architecture/index.js";
import { IntelligenceNetworkRegistry, createOpenMindIntelligenceNetwork } from "../../intelligence_architecture/network.js";
import { FileIdentityRegistry } from "../../core_systems/file_identity_registry.js";

test("synthesis groups matching claims and exposes conflicting values", () => {
  const result = synthesizeEvidence({sources:[
    {claim:"release",value:"1.0",sourceId:"a"},
    {claim:"release",value:"2.0",sourceId:"b"}
  ]});
  assert.equal(result.conflictCount,1);
  assert.equal(result.claims[0].conflict,true);
});

test("coordination creates dependency layers and rejects cycles", () => {
  const result = buildExecutionPlan({tasks:[
    {id:"a"},{id:"b",dependsOn:["a"]},{id:"c",dependsOn:["a"]}
  ]});
  assert.deepEqual(result.layers,[["a"],["b","c"]]);
  assert.equal(result.executionPerformed,false);
  assert.throws(() => buildExecutionPlan({tasks:[{id:"a",dependsOn:["b"]},{id:"b",dependsOn:["a"]}]}),/cycle/);
});

test("information store isolates tenants and versions updates", () => {
  const store = new InformationStore();
  store.put({tenantId:"t1",id:"x",value:{label:"first"}});
  const updated = store.put({tenantId:"t1",id:"x",value:{label:"second"}});
  assert.equal(updated.version,2);
  assert.equal(store.get({tenantId:"t2",id:"x"}),null);
  assert.equal(store.get({tenantId:"t1",id:"x"}).value.label,"second");
});

test("psychological capability reports wording cues, not diagnosis", () => {
  const result = analyzeCommunicationSignals({text:"Mình đang lo lắng về kỳ thi."});
  assert.ok(result.observedLanguageCues.includes("worry_language"));
  assert.equal(result.diagnostic,false);
});

test("question answering returns unknown without matching evidence", () => {
  assert.equal(answerFromEvidence({question:"Who won?",evidence:["The sky is blue."]}).status,"unknown");
  assert.equal(answerFromEvidence({question:"capital France",evidence:["The capital of France is Paris."]}).status,"answered");
});

test("reading comprehension extracts structure without claiming semantic validation", () => {
  const result = comprehendText({text:"# Heading\n\nFirst sentence. Second sentence."});
  assert.equal(result.structure.paragraphCount,2);
  assert.deepEqual(result.headings,["Heading"]);
});

test("presentation formats supplied lines without adding facts", () => {
  assert.equal(presentContent({content:"alpha\nbeta",format:"bullets"}).output,"- alpha\n- beta");
});

test("expert registry requires a domain-specific executable handler", async () => {
  const registry = new ExpertRegistry();
  registry.register({expertInfo:{id:"math-basic",domain:"Mathematics",keywords:["math"]},execute:async ({task}) => ({task})});
  assert.equal((await registry.execute({domain:"math",task:"solve"})).result.task,"solve");
});

test("non-generative AI registry rejects generative entries", () => {
  const registry = new NonGenerativeAIRegistry({includeBuiltIns:false});
  assert.throws(() => registry.register({id:"text-gen",type:"rule_based",generative:true}),/Generative AI/);
});

test("capability registry keeps each function addressable independently", async () => {
  const registry = createCapabilityRegistry();
  assert.equal(registry.has("synthesis"),true);
  assert.equal(registry.has("domain-expertise"),true);
  assert.equal((await registry.execute("domain-expertise",{domain:"unknown",task:"test"})).code,"DOMAIN_EXPERT_NOT_REGISTERED");
  assert.equal(classifyIntelligenceEntity({type:"bot",id:"study-tutor"}),"bot");
  assert.throws(() => classifyIntelligenceEntity({type:"ai_system",id:"generated-text",generative:true}),/Generative models/);
});

test("existing Vietnamese literature specialist network can register as domain experts", async () => {
  const { registerVietnameseLiteratureExperts } = await import("../../expert_systems/vietnamese_literature.js");
  const registry = new ExpertRegistry();
  const result = registerVietnameseLiteratureExperts({registry,knowledge:{}});
  assert.equal(result.registered.length,10);
  assert.ok(registry.resolve("Poetics and Literary Dictionary"));
});

test("separated architecture can be attached once to the shared core", () => {
  const services = new Map();
  const core = {
    getService:name => services.get(name) ?? null,
    registerService:(name,value) => services.set(name,value)
  };
  const architecture = attachIntelligenceArchitecture(core);
  assert.equal(core.getService("openmind.intelligenceArchitecture"),architecture);
  assert.throws(() => attachIntelligenceArchitecture(core),/already attached/);
});

test("domain expertise delegates only to an explicitly registered specialist", async () => {
  const experts = new ExpertRegistry();
  experts.register({
    expertInfo:{id:"physics-basics",domain:"Physics",keywords:["physics"]},
    execute:async ({task,input}) => ({task,input})
  });
  const capabilities = createCapabilityRegistry({expertRegistry:experts});
  const result = await capabilities.execute("domain-expertise",{
    domain:"physics",task:"explain",input:{topic:"motion"}
  });
  assert.equal(result.ok,true);
  assert.equal(result.expertId,"physics-basics");
  assert.equal(result.result.input.topic,"motion");
});

test("architecture exposes the same expert registry to domain expertise", async () => {
  const architecture = attachIntelligenceArchitecture({
    getService:() => null,
    registerService:() => {}
  });
  architecture.experts.register({
    expertInfo:{id:"chemistry-basics",domain:"Chemistry"},
    execute:async () => ({answer:"registered"})
  });
  const result = await architecture.capabilities.execute("domain-expertise",{
    domain:"Chemistry",task:"explain"
  });
  assert.equal(result.expertId,"chemistry-basics");
  assert.equal(result.result.answer,"registered");
  assert.equal(architecture.capabilities.list().length,11);
});

test("intelligence network assigns stable IDs and connects live entity registries", () => {
  const experts = new ExpertRegistry();
  experts.register({
    expertInfo:{id:"math-basics",domain:"Mathematics"},
    execute:async () => ({ok:true})
  });
  const components = [
    {id:"agent-a-component",type:"agent",agent_key:"agent-a",name:"Agent A"},
    {id:"component-a",type:"system",name:"Reusable component"}
  ];
  const runtime = {
    catalogs:{
      index:{
        runtime_components:components,
        models:[{id:"om0",name:"OM-0",status:"TRAINING_SCAFFOLD"}],
        teacher_models:[{id:"teacher-a",name:"Teacher A"}],
        master_profiles:[
          {id:"primary",role:"primary",core_id:"root"},
          {id:"specialist",role:"specialist",core_id:"child"}
        ],
        core_profiles:[
          {id:"root",role:"root"},
          {id:"child",role:"child",parent:"root"}
        ]
      },
      botRegistry:{bots:[{
        id:"bot-a",name:"Bot A",
        native_composition:{
          runtime_id:"openmind-unified-bot-runtime",
          registered_agent_ids:["agent-a-component"],
          component_ids:["component-a"],
          execution_modes:["generative"]
        }
      }]},
      platforms:{modules:[{id:"platform-a",integration_status:"REFERENCE_ONLY"}]},
      proxyTypes:{modules:[{id:"proxy-a",integration_status:"PROPOSED_ADAPTER_NOT_IMPLEMENTED"}]}
    },
    registry:{
      getAllAgentKeys:() => ["agent-a"],
      agents:{"agent-a":{name:"Agent A",capabilities:{inspect:"inspect"}}},
      getAgent:() => ({})
    },
    componentRegistry:{
      get:id => components.some(item => item.id===id) ? {enabled:true,instance:{}} : null
    },
    botRuntime:{getBotStatus:() => ({id:"bot-a",status:"PARTIALLY_AVAILABLE",canExecuteTask:true})},
    listBots:() => [{id:"bot-a",status:"PARTIALLY_AVAILABLE",canExecuteTask:true}],
    core:{getService:() => null},
    knowledge:null
  };
  const network = createOpenMindIntelligenceNetwork({runtime,expertRegistry:experts});
  assert.ok(network.get("ai_system:naive-bayes-text-classifier"));
  assert.equal(network.get("generative_model:om0").status,"TRAINING_SCAFFOLD");
  assert.ok(network.get("teacher_model:teacher-a"));
  assert.equal(network.get("agent:agent-a").metadata.entityId,"agent:agent-a");
  assert.equal(network.get("bot:bot-a").metadata.entityId,"bot:bot-a");
  assert.ok(network.get("expert:math-basics"));
  assert.ok(network.get("capability:domain-expertise"));
  assert.ok(network.listEdges({from:"bot:bot-a",to:"agent:agent-a",relation:"delegates_to"}).length);
  assert.ok(network.listEdges({from:"agent:agent-a",to:"component:agent-a-component",relation:"implemented_by"}).length);
  assert.ok(network.listEdges({from:"master:primary",to:"master:specialist",relation:"coordinates"}).length);
  assert.ok(network.listEdges({from:"core:child",to:"core:root",relation:"inherits_from"}).length);
  assert.ok(network.listEdges({from:"expert:math-basics",to:"capability:domain-expertise",relation:"exposed_through"}).length);
  assert.equal(network.get("platform:platform-a").available,false);
  assert.equal(network.get("proxy:proxy-a").available,false);
  assert.ok(network.summary().edgeCount>=8);
});

test("intelligence network rejects duplicate identities and dangling edges", () => {
  const graph = new IntelligenceNetworkRegistry();
  graph.registerNode({id:"agent:alpha",entityType:"agent"});
  assert.throws(() => graph.registerNode({id:"agent:alpha",entityType:"agent"}),/Duplicate/);
  assert.throws(() => graph.connect({from:"agent:alpha",to:"bot:missing",relation:"delegates_to"}),/Unknown target/);
});

test("entity classifier keeps generative models distinct from non-generative AI", () => {
  assert.equal(classifyIntelligenceEntity({type:"generative_model",id:"om0"}),"generative_model");
  assert.equal(classifyIntelligenceEntity({type:"ai_system",id:"knn",generative:false}),"ai_system");
  assert.throws(() => classifyIntelligenceEntity({type:"ai_system",id:"text-model",generative:true}),/Generative models/);
});

test("file identity registry exposes ID, logical owner, provenance, lifecycle and dependency metadata",async()=>{
  const path="library/core_systems/example/index.js";
  const record={
    file_id:"om-file:"+path,path,entity_class:"Module",domain:"core",role:"identity-test",
    lifecycle_state:"ACTIVE",input_contract:["test input"],output_contract:["test metadata"],
    composability:{composable_with:[],rule:"No implicit dependencies."},
    owner:{owner_id:"component:example",owner_ids:["component:example"],owner_type:"component",owner_path:"library/core_systems/example",basis:"DISCOVERED_COMPONENT_MANIFEST",accountable_human_owner:"NOT_DECLARED"},
    provenance:{origin_kind:"NATIVE_COMPONENT_RESOURCE",evidence:"DISCOVERED_COMPONENT_MANIFEST",source_repository:null,source_commit:null,source_paths:[],source_verification:"PATH_OR_REGISTRY_CLASSIFICATION_ONLY"},
    dependency_assessment:{status:"MANIFEST_DECLARED",declaration_source:"CATALOG/discovered-components.json#example",manifest_dependencies:["nodejs-standard-library"],resolved_component_dependency_ids:[],other_dependency_labels:["nodejs-standard-library"],composability_relation_refs:[],static_import_scan:"NOT_PERFORMED"},
    evidence_level:"TEST",io_evidence:"TEST",content_review:"TEST",review_required:false
  };
  const shardPath="CATALOG/file-architecture-map/files/part-001.json";
  const map={
    schema_version:1,branch:"main",source_snapshot_commit:"test",
    file_shards:{count:1,shard_count:1,shards:[{path:shardPath,count:1,first_path:path,last_path:path}]},
    coverage:{architecture_records:1,tracked_file_paths:1},
    summary:{file_count:1,files_needing_content_review:0},
    stable_identity_ledger:{schema_version:1,count:1,records:[{path,file_id:record.file_id,stable_id:"OM-FILE-000001"}]}
  };
  const repositoryRoot = resolvePath("/repo");
  const files=new Map([
    [resolvePath(repositoryRoot,"CATALOG/file-architecture-map.json"),JSON.stringify(map)],
    [resolvePath(repositoryRoot,shardPath),JSON.stringify([record])],
    [resolvePath(repositoryRoot,"CATALOG/identity-network.json"),JSON.stringify({submodules:[]})]
  ]);
  const registry=new FileIdentityRegistry({
    repositoryRoot,
    readFileImpl:async value=>{
      const content=files.get(String(value).replace(/\\\\/g,"/"));
      if(content===undefined)throw new Error("Unexpected identity file read: "+String(value));
      return content;
    }
  });
  const summary=await registry.load();
  const metadata=registry.getMetadata("OM-FILE-000001");
  assert.equal(summary.fileCount,1);
  assert.equal(metadata.owner.owner_id,"component:example");
  assert.equal(metadata.provenance.origin_kind,"NATIVE_COMPONENT_RESOURCE");
  assert.equal(metadata.dependencyAssessment.status,"MANIFEST_DECLARED");
  assert.equal(metadata.lifecycleState,"ACTIVE");
  assert.equal(registry.getRelationships(path).owner.owner_id,"component:example");
});



test("language capability preserves protected literals and reports only conservative language hints", async () => {
  const registry = createCapabilityRegistry();
  const result = await registry.execute("language", {
    text: "Tiếng Việt xử lý 42% dữ liệu qua API.",
    outputLanguage: "en"
  });
  assert.equal(result.conservativeLanguageHint, "vi");
  assert.ok(result.protectedTokens.includes("42%"));
  assert.ok(result.protectedTokens.includes("API"));
  assert.equal(result.translationRequested, false);
  assert.match(result.limitation, /does not translate/);
});

test("evidence calibration surfaces conflict and never labels a claim verified", async () => {
  const registry = createCapabilityRegistry();
  const result = await registry.execute("evidence-calibration", { claims: [
    { id: "c1", text: "A test claim", evidence: [
      { sourceId: "source-a", assessment: "supports" },
      { sourceId: "source-b", assessment: "contradicts" }
    ]},
    { id: "c2", text: "An unsupported claim", evidence: [] }
  ]});
  assert.equal(result.claims[0].status, "conflicted");
  assert.equal(result.claims[0].verified, false);
  assert.equal(result.claims[1].status, "no_evidence");
});

test("practical execution only prepares a dependency plan and requires host approval for external effects", async () => {
  const registry = createCapabilityRegistry();
  const result = await registry.execute("practical-execution", {
    goal: "Publish a report",
    tasks: [{ id: "publish", capability: "document.publish", effect: "external" }]
  });
  assert.equal(result.executionPerformed, false);
  assert.equal(result.externalSideEffectsPerformed, false);
  assert.equal(result.requiresActionSpecificApproval, true);
  assert.equal(result.tasks[0].authorization, "host_authorization_and_action_specific_approval_required");
});

test("capability runtime composes a DAG and binds one capability output into the next", async () => {
  const { CapabilityRuntime } = await import("../index.js");
  const runtime = new CapabilityRuntime();
  const result = await runtime.run([
    { id: "read", capability: "reading-comprehension", input: {
      text: "# Topic\n\nA sample sentence. Another sample sentence."
    }},
    { id: "answer", capability: "question-answering", dependsOn: ["read"],
      input: { question: "sample sentence" },
      bindings: { evidence: { from: "read", path: "openingSentences" } }
    }
  ]);
  assert.equal(result.status, "completed");
  assert.equal(result.completed, 2);
  assert.equal(result.results[1].result.status, "answered");
});

test("capability runtime blocks failed dependencies but continues independent work", async () => {
  const { CapabilityRuntime } = await import("../index.js");
  const runtime = new CapabilityRuntime();
  const result = await runtime.run([
    { id: "specialist", capability: "domain-expertise", input: { domain: "unknown", task: "review" } },
    { id: "dependent", capability: "presentation", dependsOn: ["specialist"], input: { content: "must not run" } },
    { id: "parallel", capability: "language", input: { text: "Tiếng Việt" } }
  ]);
  assert.equal(result.status, "partial");
  assert.equal(result.results[0].status, "unavailable");
  assert.equal(result.results[1].status, "blocked");
  assert.equal(result.results[2].status, "completed");
});

test("capability runtime enforces cycle, binding, timeout, cancellation and stop-on-error boundaries", async () => {
  const { CapabilityRuntime } = await import("../index.js");
  const runtime = new CapabilityRuntime();
  await assert.rejects(() => runtime.run([
    { id: "a", capability: "language", dependsOn: ["b"], input: {} },
    { id: "b", capability: "language", dependsOn: ["a"], input: {} }
  ]), /cycle/);
  await assert.rejects(() => runtime.run([
    { id: "a", capability: "language", input: {}, bindings: { text: { from: "missing", path: "" } } }
  ]), /must depend on binding source/);
  await assert.rejects(() => runtime.run([
    { id: "a", capability: "language", input: {}, bindings: { "__proto__.polluted": { from: "b", path: "" } }, dependsOn: ["b"] },
    { id: "b", capability: "language", input: {} }
  ]), /invalid binding/);

  const hangingRegistry = {
    list: () => [{ id: "wait", available: true }],
    execute: (_id, _input, { signal }) => new Promise(resolve => {
      signal.addEventListener("abort", () => resolve({ ok: false, status: "cancelled" }), { once: true });
    })
  };
  const timedRuntime = new CapabilityRuntime({ registry: hangingRegistry, timeoutMs: 30 });
  const timed = await timedRuntime.run([{ id: "wait", capability: "wait", input: {} }]);
  assert.equal(timed.results[0].status, "timed_out");

  const controller = new AbortController();
  const cancelRuntime = new CapabilityRuntime({ registry: hangingRegistry, timeoutMs: 1000 });
  const pending = cancelRuntime.run([{ id: "wait", capability: "wait", input: {} }], { signal: controller.signal });
  controller.abort();
  const cancelled = await pending;
  assert.equal(cancelled.results[0].status, "cancelled");

  const stopped = await runtime.run([
    { id: "missing", capability: "domain-expertise", input: { domain: "unknown", task: "review" } },
    { id: "later", capability: "presentation", dependsOn: ["missing"], input: { content: "not run" } }
  ], { stopOnError: true });
  assert.equal(stopped.results[1].status, "skipped");
});


test("system declaration graph covers files, submodules, training, Skills/Prompts and runtime participants", () => {
  const fileRecord = {
    file_id:"om-file:library/agent_systems/example/index.js",
    stable_id:"OM-FILE-000001",
    path:"library/agent_systems/example/index.js",
    entity_class:"Agent",
    domain:"agent_systems",
    role:"Example agent implementation",
    lifecycle_state:"ACTIVE",
    component_id:"agent-a-component",
    owner:{owner_id:"component:agent-a-component",owner_ids:["component:agent-a-component"]},
    provenance:{origin_kind:"NATIVE_COMPONENT"},
    composability:{composable_with:[{target_type:"component",target_id:"component-a"}]},
    review_required:false
  };
  const messageBus = {
    listParticipants:() => [{
      id:"bot:bot-a",role:"task-bot",domain:"research",
      fileId:fileRecord.file_id,allowedTypes:["bot.message"],eventTypes:["bot.broadcast"]
    }]
  };
  const runtime = {
    catalogs:{
      index:{
        runtime_components:[
          {id:"agent-a-component",type:"agent",agent_key:"agent-a",name:"Agent A"},
          {id:"component-a",type:"system",name:"Reusable component"}
        ],
        models:[{id:"om0",name:"OM-0",status:"TRAINING_SCAFFOLD"}],
        teacher_models:[],
        master_profiles:[{id:"primary",role:"primary",core_id:"root"}],
        core_profiles:[{id:"root",role:"root"}]
      },
      botRegistry:{bots:[{
        id:"bot-a",name:"Bot A",
        native_composition:{component_ids:["component-a"],registered_agent_ids:["agent-a-component"]}
      }]},
      botSkillPromptRegistry:{status:"DRAFT_REVIEW_REQUIRED",entries:[{
        botId:"bot-a",skillId:"skill-a",promptId:"prompt-a",
        skillPath:"skills/task-bots/bot-a/skill-a.md",
        promptPath:"prompts/task-bots/bot-a/prompt-a.md",
        status:"draft-review-required"
      }]},
      machineLearningRegistry:{
        machine_learning_modules:["knn-classifier"],
        related_modules:{vector_similarity_index:"library/knowledge_systems/vector_similarity_index/"}
      },
      identityNetwork:{submodules:[{
        id:"om-submodule:sources/example",
        path:"sources/example",
        name:"Example source",
        pinned_commit:"0123456789abcdef",
        content_review_status:"TREE_INDEXED_CONTENT_PENDING",
        tree_inventory:{entry_count:4,file_count:3}
      }]},
      systemManifest:{schema_version:1,id:"openmind-universal-system-manifest",name:"OpenMind",status:"DECLARED"},
      generalAgentCurriculum:{
        id:"primary-curriculum",status:"TRAINING_DATA_PENDING",
        competencies:[{id:"synthesis",name:"Synthesis",objectives:["Compare evidence"],assessment:["Evidence trace"]}]
      },
      agentCompetencyCurriculum:{
        id:"task-bot-curriculum",status:"TRAINING_DATA_PENDING",
        sharedCompetencies:[{id:"collaboration",name:"Collaboration",objectives:["Delegate safely"],assessment:["Handoff"]}],
        agents:{"bot-a":{specialty:"Research",modules:[{id:"source-review",objectives:["Review sources"],assessment:["Trace sources"]}]}}
      },
      registeredAgentCurriculum:{
        id:"registered-agent-curriculum",status:"TRAINING_DATA_PENDING",
        sharedCompetencies:[{id:"domain_expertise",name:"Domain expertise",objectives:["Use known methods"],assessment:["Check method"]}],
        agents:{"agent-a":{specialty:"QA",modules:[{id:"qa-review",objectives:["Review"],assessment:["Pass criteria"]}]}}
      },
      expandedCapabilities:{capabilities:[{id:"future-vision",name:"Future vision",status:"NOT_IMPLEMENTED"}]},
      futureAgentRoles:{roles:[{id:"future-video-agent",name:"Video Agent",implementation_status:"PROPOSED_ROLE_NOT_IMPLEMENTED"}]},
      historicalModules:{modules:[{id:"old-retriever",name:"Old retriever",status:"SOURCE_ONLY"}]},
      repositories:[{id:"example-repo",repository:"owner/example",status:"ARCHIVE_ONLY"}],
      metadataFields:{fields:[{key:"ai.hub.id",type:"string",classification:"internal"}]},
      integratedEcosystem:{catalogs:[{id:"platforms",title:"Platform catalog",activation_state:"REFERENCE_ONLY"}]},
      gdscriptModules:{modules:[{id:"godot-helper",name:"Godot helper",status:"CATALOG_ONLY"}]},
      platforms:{modules:[]},
      proxyTypes:{modules:[]}
    },
    registry:{
      getAllAgentKeys:() => ["agent-a"],
      agents:{"agent-a":{name:"Agent A",capabilities:{inspect:"inspect"}}},
      getAgent:() => ({})
    },
    componentRegistry:{
      get:id => ["agent-a-component","component-a"].includes(id) ? {enabled:true,instance:{}} : null
    },
    botRuntime:{getBotStatus:() => ({id:"bot-a",status:"PARTIALLY_AVAILABLE",canExecuteTask:true})},
    listBots:() => [{id:"bot-a",status:"PARTIALLY_AVAILABLE",canExecuteTask:true}],
    core:{
      getService:name => name==="fileIdentityRegistry" ? {
        loaded:true,
        list:() => [fileRecord]
      } : name==="identityMessageBus" ? messageBus : null,
      listServices:() => new Map([["identityMessageBus",messageBus]])
    },
    masterCouncil:{messageBus}
  };
  const network=createOpenMindIntelligenceNetwork({runtime});
  assert.equal(network.get("system:openmind").metadata.manifestId,"openmind-universal-system-manifest");
  assert.ok(network.get("file:om-file-000001"));
  assert.ok(network.get("submodule:sources-example"));
  assert.ok(network.get("skill:skill-a"));
  assert.ok(network.get("prompt:prompt-a"));
  assert.ok(network.get("skill_prompt_pair:bot-a"));
  assert.ok(network.get("training_framework:primary-curriculum"));
  assert.ok(network.get("training_profile:task-bot-bot-a"));
  assert.ok(network.get("training_module:task-bot-bot-a.source-review"));
  assert.ok(network.get("ml_algorithm:knn-classifier"));
  assert.ok(network.get("catalog_capability:future-vision"));
  assert.ok(network.get("future_agent_role:future-video-agent"));
  assert.ok(network.get("historical_module:old-retriever"));
  assert.ok(network.get("source_repository:example-repo"));
  assert.ok(network.get("metadata_field:ai.hub.id"));
  assert.ok(network.get("integrated_catalog:platforms"));
  assert.ok(network.get("gdscript_module:godot-helper"));
  assert.ok(network.get("participant:bot-bot-a"));
  assert.ok(network.listEdges({from:"bot:bot-a",to:"skill:skill-a",relation:"has_skill"}).length);
  assert.ok(network.listEdges({from:"participant:bot-bot-a",to:"bot:bot-a",relation:"represents"}).length);
  assert.ok(network.listEdges({from:"file:om-file-000001",to:"component:agent-a-component",relation:"belongs_to"}).length);
  assert.ok(network.listEdges({from:"system:openmind",to:"file:om-file-000001",relation:"declares"}).length);
  const declaration=network.getSystemManifest();
  assert.equal(declaration.summary.declaredFileIdentities,1);
  assert.equal(declaration.summary.submoduleGitlinks,1);
  assert.equal(declaration.summary.botSkillPromptPairs,1);
});


test("calculation capability evaluates deterministic expressions without executing code", async () => {
  const registry = createCapabilityRegistry();
  const result = await registry.execute("calculation", {expression: "2 + 3 * (4 - 1)"});
  assert.equal(result.ok, true);
  assert.equal(result.value, 11);
  await assert.rejects(registry.execute("calculation", {expression: "1 / 0"}), /Division by zero/);
  await assert.rejects(registry.execute("calculation", {expression: "process.exit()"}), /Unknown function or constant/);
});
