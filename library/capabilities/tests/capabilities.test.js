import test from "node:test";
import assert from "node:assert/strict";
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
  assert.throws(() => classifyIntelligenceEntity({type:"ai_system",generative:true}),/Generative models/);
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
  assert.equal(architecture.capabilities.list().length,8);
});
