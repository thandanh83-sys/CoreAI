import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AgentCompetencyTrainingSystem, defaultAgentCompetencyTraining } from "../index.js";
import { AgentRegistry, AgentMap } from "../../registry.js";
import {
  defaultNonGenerativeAICompetencyTraining,
  NON_GENERATIVE_USER_COMPETENCIES,
  nonGenerativeAIRegistry
} from "../../../ai_systems/index.js";

test("discovers exactly the five registered non-bot agent profiles", () => {
  assert.deepEqual(defaultAgentCompetencyTraining.listAgentKeys(), [
    "game-content-qa", "local-knowledge", "needs-driven-utility", "network-policy", "prompt-linter"
  ]);
  assert.equal(defaultAgentCompetencyTraining.getProfile("native-bot-capabilities"), null);
});

test("exposes all requested shared competencies and specialty plans", () => {
  for (const key of defaultAgentCompetencyTraining.listAgentKeys()) {
    const plan = defaultAgentCompetencyTraining.getTrainingPlan(key);
    assert.equal(plan.sharedCompetencies.length, 11);
    assert.ok(plan.specialtyModules.length > 0);
    assert.ok(plan.workflow.length > 0);
    assert.ok(plan.boundaries.length > 0);
  }
});

test("builds bounded operational guidance without claiming trained weights", () => {
  const instructions = defaultAgentCompetencyTraining.buildInstructions("local-knowledge");
  assert.match(instructions, /not model-weight training/i);
  assert.ok(instructions.length <= 12000);
  assert.equal(defaultAgentCompetencyTraining.buildInstructions("unknown-agent"), "");
});

test("checkpoint remains incomplete when evidence or competencies are missing", () => {
  const result = defaultAgentCompetencyTraining.evaluateCheckpoint("network-policy", {
    checkpointId:"cp-1", evaluator:"test-suite", assessments:[]
  });
  assert.equal(result.status, "ASSESSMENT_INCOMPLETE");
  assert.equal(result.ok, false);
  assert.ok(result.missing.length > 0);
});

test("checkpoint passes only when every shared and specialty criterion has evidence", () => {
  const plan = defaultAgentCompetencyTraining.getTrainingPlan("game-content-qa");
  const assessments = [
    ...plan.sharedCompetencies.map(x => ({competencyId:x.id,passed:true,evidence:"Verified with reproducible fixture and assertion."})),
    ...plan.specialtyModules.map(x => ({competencyId:x.id,passed:true,evidence:"Verified with reproducible fixture and assertion."})),
    {competencyId:plan.qualityGate.id,passed:true,evidence:"Evidence provenance and independent fixture check recorded."}
  ];
  const result = defaultAgentCompetencyTraining.evaluateCheckpoint("game-content-qa", {
    checkpointId:"fixture-suite-v1",evaluator:"automated-test",assessments
  });
  assert.equal(result.status, "CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW");
  assert.equal(result.score, 100);
  assert.equal(result.modelWeightTraining, "NOT_PERFORMED_OR_VERIFIED");
});

test("rejects duplicate and unknown competency identifiers", () => {
  assert.throws(() => defaultAgentCompetencyTraining.evaluateCheckpoint("prompt-linter", {
    assessments:[{competencyId:"synthesis",passed:true,evidence:"Evidence is sufficiently detailed."},{competencyId:"synthesis",passed:true,evidence:"Duplicate evidence record."}]
  }), /Duplicate assessment/);
  assert.throws(() => defaultAgentCompetencyTraining.evaluateCheckpoint("prompt-linter", {
    assessments:[{competencyId:"made-up",passed:true,evidence:"Evidence is sufficiently detailed."}]
  }), /Unknown competency/);
});

test("validates custom curriculum and thresholds", () => {
  assert.throws(() => new AgentCompetencyTrainingSystem({passingScore:0}), /passingScore/);
});


test("covers every enabled registered non-bot agent in the live catalog", () => {
  const catalog = JSON.parse(readFileSync(new URL("../../../../CATALOG/index.json", import.meta.url), "utf8"));
  const report = defaultAgentCompetencyTraining.auditRegistryComponents(catalog.runtime_components);
  assert.equal(report.status, "COVERAGE_COMPLETE");
  assert.deepEqual(report.eligibleAgentKeys, [
    "game-content-qa", "local-knowledge", "needs-driven-utility", "network-policy", "prompt-linter"
  ]);
  assert.deepEqual(report.uncoveredAgentKeys, []);
  assert.deepEqual(report.staleProfileKeys, []);
  assert.deepEqual(report.excludedAgentKeys, ["native-bot-capabilities"]);
});

test("fails coverage when a newly registered eligible agent lacks a curriculum", () => {
  const report = defaultAgentCompetencyTraining.auditRegistryComponents([
    { type: "agent", id: "new-agent", agent_key: "new-agent", enabled: true, tags: [] }
  ]);
  assert.equal(report.status, "COVERAGE_GAPS");
  assert.deepEqual(report.uncoveredAgentKeys, ["new-agent"]);
});

test("does not classify disabled, non-agent or explicitly bot-tagged entries as training targets", () => {
  const catalog = JSON.parse(readFileSync(new URL("../../../../CATALOG/index.json", import.meta.url), "utf8"));
  const report = defaultAgentCompetencyTraining.auditRegistryComponents([
    ...catalog.runtime_components,
    { type: "agent", id: "disabled-agent", agent_key: "disabled-agent", enabled: false },
    { type: "system", id: "system-component", agent_key: "system-component", enabled: true },
    { type: "agent", id: "task-bot", agent_key: "task-bot", enabled: true, tags: ["task-bot"] }
  ]);
  assert.equal(report.status, "COVERAGE_COMPLETE");
  assert.deepEqual(report.eligibleAgentKeys, [
    "game-content-qa", "local-knowledge", "needs-driven-utility", "network-policy", "prompt-linter"
  ]);
  assert.deepEqual(report.excludedAgentKeys, ["native-bot-capabilities", "task-bot"]);
});

test("exposes an operational competency contract for each in-scope agent", () => {
  for (const key of defaultAgentCompetencyTraining.listAgentKeys()) {
    const contract = defaultAgentCompetencyTraining.getCompetencyContract(key);
    assert.equal(contract.agentKey, key);
    assert.equal(contract.sharedCompetencyIds.length, 11);
    assert.equal(contract.qualityGateCompetencyId, "evidence_calibration");
    assert.ok(contract.requiredCompetencyIds.includes("evidence_calibration"));
    assert.ok(contract.specialtyModuleIds.length > 0);
    assert.match(contract.instructions, /OPENMIND REGISTERED-AGENT COMPETENCY CONTRACT/);
    assert.equal(contract.modelWeightTraining, "NOT_PERFORMED_OR_VERIFIED");
  }
});


test("reports enabled agent registrations without stable agent keys", () => {
  const report = defaultAgentCompetencyTraining.auditRegistryComponents([
    { type: "agent", id: "malformed-agent", enabled: true, tags: [] }
  ]);
  assert.equal(report.status, "COVERAGE_GAPS");
  assert.deepEqual(report.invalidAgentComponentIds, ["malformed-agent"]);
});


test("registers 20 one-file Skills and 20 one-file Prompts with unique IDs", () => {
  const entries=defaultAgentCompetencyTraining.skillPromptRegistry.entries;
  assert.equal(entries.length,20);
  const ids=entries.flatMap(item=>[item.skillId,item.promptId]);
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(new Set(entries.map(item=>item.skillPath)).size,entries.length);
  assert.equal(new Set(entries.map(item=>item.promptPath)).size,entries.length);
  for(const entry of entries){
    const skill=defaultAgentCompetencyTraining.getSkill(entry.skillId);
    const prompt=defaultAgentCompetencyTraining.getPrompt(entry.promptId);
    assert.ok(skill.content.includes('id: "'+entry.skillId+'"'));
    assert.ok(prompt.content.includes('id: "'+entry.promptId+'"'));
    assert.ok(prompt.content.includes('skill_id: "'+entry.skillId+'"'));
    assert.ok(skill.content.includes(entry.promptId));
  }
});

test("every in-scope Agent receives ten shared and two specialty Skill/Prompt pairs", () => {
  for(const key of defaultAgentCompetencyTraining.listAgentKeys()){
    const pairs=defaultAgentCompetencyTraining.listSkillPromptPairs(key);
    assert.equal(pairs.length,12);
    assert.equal(pairs.filter(x=>x.scope==="shared").length,10);
    assert.equal(pairs.filter(x=>x.scope==="specialty").length,2);
    const bundle=defaultAgentCompetencyTraining.getTrainingBundle(key);
    assert.equal(bundle.skills.length,12);
    assert.equal(bundle.prompts.length,12);
  }
});

test("skill and prompt lookup rejects unknown IDs and excludes bot capability agent", () => {
  assert.equal(defaultAgentCompetencyTraining.getSkill("unknown-skill"),null);
  assert.equal(defaultAgentCompetencyTraining.getPrompt("unknown-prompt"),null);
  assert.equal(defaultAgentCompetencyTraining.getTrainingBundle("native-bot-capabilities"),null);
});

test("every Skill and Prompt has its own file and unique entity ID", () => {
  const entries = defaultAgentCompetencyTraining.skillPromptRegistry.entries;
  assert.equal(entries.length, 20);
  const entityIds = entries.flatMap(entry => [entry.skillId, entry.promptId]);
  const resourcePaths = entries.flatMap(entry => [entry.skillPath, entry.promptPath]);
  assert.equal(new Set(entityIds).size, entityIds.length);
  assert.equal(new Set(resourcePaths).size, resourcePaths.length);
  for (const entry of entries) {
    const skill = defaultAgentCompetencyTraining.getSkill(entry.skillId);
    const prompt = defaultAgentCompetencyTraining.getPrompt(entry.promptId);
    assert.ok(skill);
    assert.ok(prompt);
    assert.match(skill.content, new RegExp('^id: "' + entry.skillId + '"$', "m"));
    assert.match(prompt.content, new RegExp('^id: "' + entry.promptId + '"$', "m"));
    assert.match(prompt.content, new RegExp('^skill_id: "' + entry.skillId + '"$', "m"));
  }
});

test("registers the Skill/Prompt authoring pair for every in-scope Agent", () => {
  for (const key of defaultAgentCompetencyTraining.listAgentKeys()) {
    const pair = defaultAgentCompetencyTraining.listSkillPromptPairs(key).find(item => item.competencyId === "skill_prompt_authoring");
    assert.ok(pair);
    assert.equal(pair.scope, "shared");
    assert.equal(defaultAgentCompetencyTraining.getSkill(pair.skillId).id, pair.skillId);
    assert.equal(defaultAgentCompetencyTraining.getPrompt(pair.promptId).id, pair.promptId);
  }
});


test("unified training scope covers all registered non-generative AI targets and excludes generative systems", () => {
  const report=defaultNonGenerativeAICompetencyTraining.getCoverageReport();
  assert.equal(report.status,"COVERAGE_COMPLETE");
  assert.equal(report.targetCount,25);
  assert.equal(report.coveredCount,25);
  assert.deepEqual(report.counts,{
    "domain-expert-network":1,
    "non-generative-ai":9,
    "registered-agent":6,
    "task-bot":9
  });
  assert.equal(report.generativeAIExcluded,true);
  assert.equal(report.policy.generativeModelWeightsModified,false);
  assert.deepEqual(report.competencies,NON_GENERATIVE_USER_COMPETENCIES.map(item=>item.id));
  assert.equal(defaultNonGenerativeAICompetencyTraining.getTrainingPlan("openmind-primary"),null);
  assert.equal(defaultNonGenerativeAICompetencyTraining.getTrainingPlan("generative-runtime"),null);
});

test("every registered Agent and task Bot has a separate training plan", () => {
  const report=defaultNonGenerativeAICompetencyTraining.getCoverageReport();
  assert.equal(report.status,"COVERAGE_COMPLETE");
  for(const targetId of [
    "agent:game-content-qa","agent:local-knowledge","agent:needs-driven-utility",
    "agent:network-policy","agent:prompt-linter","agent:native-bot-capabilities"
  ]) {
    const plan=defaultNonGenerativeAICompetencyTraining.getTrainingPlan(targetId);
    assert.ok(plan, targetId);
    assert.ok(plan.requiredCompetencyIds.length>0);
    assert.equal(plan.targetId,targetId);
  }
  for(const targetId of [
    "bot:research-analyst","bot:study-tutor","bot:software-engineer",
    "bot:document-analyst","bot:content-studio","bot:voice-assistant",
    "bot:multimodal-observer","bot:project-coordinator","bot:robotics-researcher"
  ]) {
    const plan=defaultNonGenerativeAICompetencyTraining.getTrainingPlan(targetId);
    assert.ok(plan, targetId);
    assert.equal(plan.sharedCompetencies.length,11);
    assert.ok(plan.requiredCompetencyIds.includes("domain_expertise"));
    assert.ok(plan.requiredCompetencyIds.includes("question_answering"));
    assert.ok(plan.requiredCompetencyIds.includes("reading_comprehension"));
    assert.ok(plan.requiredCompetencyIds.includes("presentation"));
    assert.ok(plan.requiredCompetencyIds.includes("language"));
  }
});

test("classical ML and deterministic specialist AI have domain-specific evaluation plans", () => {
  const expected=[
    "ai_system:naive-bayes-text-classifier",
    "ai_system:knn-classifier",
    "ai_system:decision-tree-classifier",
    "ai_system:kmeans-clustering",
    "ai_system:collaborative-filtering-recommender",
    "ai_system:q-learning-agent",
    "ai_system:probability-averaging-ensemble",
    "ai_system:game-content-validator",
    "ai_system:vietnamese-poetry-surface-analyzer"
  ];
  for(const targetId of expected) {
    const plan=defaultNonGenerativeAICompetencyTraining.getTrainingPlan(targetId);
    assert.ok(plan,targetId);
    assert.ok(plan.trainingApi.length>0);
    assert.ok(plan.technicalCompetencies.length>=5);
    assert.ok(plan.specialtyModules.length>=2);
    assert.equal(plan.evaluation.humanReviewRequired,true);
    assert.equal(plan.evaluation.automaticPromotion,false);
  }
  assert.equal(nonGenerativeAIRegistry.list().length,9);
  assert.throws(()=>nonGenerativeAIRegistry.register({
    id:"fake-generative-model",type:"supervised_learning",generative:true
  }),/Generative AI/);
});

test("native deterministic Agent checkpoints use contract evidence instead of an out-of-scope Agent evaluator", () => {
  const plan=defaultNonGenerativeAICompetencyTraining.getTrainingPlan("agent:native-bot-capabilities");
  const report={
    checkpointId:"native-agent-contract-v1",
    evaluator:"node-regression-suite",
    heldOutCases:12,
    baselineScore:0.95,
    candidateScore:0.98,
    evaluationFingerprint:"a".repeat(64),
    assessments:plan.requiredCompetencyIds.map(competencyId=>({
      competencyId,passed:true,evidence:"Verified against bounded input and output fixtures.",heldOutCases:12
    }))
  };
  const result=defaultNonGenerativeAICompetencyTraining.evaluateCheckpoint("agent:native-bot-capabilities",report);
  assert.equal(result.status,"CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW");
  assert.equal(result.modelWeightTraining,"NOT_APPLICABLE_OR_NOT_VERIFIED");
});

test("ML checkpoints require dataset provenance, held-out metrics and a reported fitted artifact", () => {
  const plan=defaultNonGenerativeAICompetencyTraining.getTrainingPlan("ai_system:naive-bayes-text-classifier");
  const report={
    checkpointId:"naive-bayes-holdout-v1",
    evaluator:"independent-benchmark-runner",
    datasetFingerprint:"b".repeat(64),
    artifactFingerprint:"c".repeat(64),
    heldOutCases:40,
    baselineMetrics:{macro_f1:0.72},
    candidateMetrics:{macro_f1:0.86},
    assessments:[
      ...plan.technicalCompetencies,
      ...plan.specialtyModules
    ].map(item=>({
      competencyId:item.id,passed:true,evidence:"Measured with a frozen held-out fixture and reproducible runner.",heldOutCases:40
    }))
  };
  const result=defaultNonGenerativeAICompetencyTraining.evaluateCheckpoint("ai_system:naive-bayes-text-classifier",report);
  assert.equal(result.status,"CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW");
  assert.equal(result.metric.improved,true);
  assert.equal(result.heldOutCases,40);
  assert.equal(result.humanReviewRequired,true);
  assert.equal(result.automaticPromotion,false);
  const incomplete=defaultNonGenerativeAICompetencyTraining.evaluateCheckpoint("ai_system:naive-bayes-text-classifier",{
    checkpointId:"missing-data",evaluator:"test",assessments:[]
  });
  assert.equal(incomplete.status,"ASSESSMENT_INCOMPLETE");
});

test("expert network training remains conditional on its real adapter and source evidence", () => {
  const plan=defaultNonGenerativeAICompetencyTraining.getTrainingPlan("expert:vietnamese-literature-specialist-network");
  assert.equal(plan.availability,"CONDITIONALLY_AVAILABLE");
  assert.ok(plan.domainKeys.includes("literature"));
  assert.ok(plan.boundaries.some(item=>item.includes("Translation")));
});

test("unified training target identifiers never include Generative AI, providers or model weights", () => {
  const ids=defaultNonGenerativeAICompetencyTraining.listTargets().map(item=>item.id);
  assert.ok(ids.every(id=>!/(generative|provider|foundation-model|openmind-primary)/i.test(id)));
  assert.ok(ids.includes("agent:native-bot-capabilities"));
  assert.ok(ids.includes("ai_system:game-content-validator"));
});


test("AgentRegistry dispatch injects the selected Agent's competency plan into its runtime payload", async () => {
  const agentKey="local-knowledge";
  const info=AgentRegistry.agents[agentKey];
  assert.ok(info,"registered Agent must exist");
  const [capability,methodName]=Object.entries(info.capabilities)[0]||[];
  assert.ok(capability);
  assert.ok(methodName);
  const original=AgentMap[agentKey][methodName];
  assert.equal(typeof original,"function");
  AgentMap[agentKey][methodName]=payload=>payload;
  try {
    const payload=await AgentRegistry.dispatch(capability,{probe:"runtime-contract"},{agentKey});
    assert.equal(payload.probe,"runtime-contract");
    assert.equal(payload.competencyTraining.targetId,"agent:"+agentKey);
    assert.equal(payload.competencyTraining.status,"CURRICULUM_READY_EVIDENCE_PENDING");
    assert.equal(payload.competencyTraining.plan.agentKey,agentKey);
    assert.ok(payload.competencyTraining.instructions.length>100);
  } finally {
    AgentMap[agentKey][methodName]=original;
  }
});

test("classical AI training plans name only real implementation APIs and distinguish Q-table updates from weight fitting", () => {
  const plans=[
    ["ai_system:naive-bayes-text-classifier",["fit(texts, labels)","predictProba(text)","classify(text)"]],
    ["ai_system:knn-classifier",["fit(features, labels)","kneighbors(query, options)","predictProba(query)"]],
    ["ai_system:decision-tree-classifier",["fit(features, labels)","predictProba(input)","exportTree()"]],
    ["ai_system:kmeans-clustering",["fit(features)","fitPredict(features)","stats() (includes inertia and convergence)"]],
    ["ai_system:collaborative-filtering-recommender",["fit(ratings)","predictRating(userId, itemId)","recommend(userId, options)"]],
    ["ai_system:probability-averaging-ensemble",["fit(features, labels)","predictProba(row)","createNativeKnnDecisionTreeEnsemble(options)"]],
    ["ai_system:game-content-validator",["validateGameContent(kind, entityId, value, options)"]],
    ["ai_system:vietnamese-poetry-surface-analyzer",["VietnamesePoetrySurfaceAnalyzer.analyze(text, options)"]]
  ];
  for(const [targetId,requiredApis] of plans) {
    const plan=defaultNonGenerativeAICompetencyTraining.getTrainingPlan(targetId);
    for(const api of requiredApis)assert.ok(plan.trainingApi.includes(api),targetId+" missing "+api);
  }
  const qLearning=defaultNonGenerativeAICompetencyTraining.getTrainingPlan("ai_system:q-learning-agent");
  assert.ok(qLearning.trainingApi.some(api=>api.startsWith("chooseAction(")));
  assert.ok(qLearning.trainingApi.some(api=>api.startsWith("update(")));
  assert.equal(qLearning.evaluation.artifactKind,"q_table_state");
  assert.equal(qLearning.evaluation.requireArtifactFingerprint,true);
  assert.equal(qLearning.modelWeightTraining,"NOT_PERFORMED_BY_CURRICULUM_OR_EVALUATOR");
});


test("Agent Skill/Prompt runtime loader fails closed while the registry remains draft",()=>{
  const bundle=defaultAgentCompetencyTraining.getApprovedRuntimeBundle("game-content-qa");
  assert.equal(bundle.status,"DRAFT_REVIEW_REQUIRED");
  assert.equal(bundle.loaded,false);
  assert.deepEqual(bundle.skills,[]);
  assert.deepEqual(bundle.prompts,[]);
});

test("Agent Skill/Prompt runtime loader loads only approved, correctly linked frontmatter",()=>{
  const entry=defaultAgentCompetencyTraining.skillPromptRegistry.entries[0];
  const registry=structuredClone(defaultAgentCompetencyTraining.skillPromptRegistry);
  registry.status="APPROVED";
  registry.entries=[entry];
  const agentKeys=JSON.stringify(entry.agentKeys);
  const resources={
    [entry.skillPath]:[
      "---",'id: "'+entry.skillId+'"','kind: "agent-skill"','version: "1.0.0"','status: "approved"',
      'scope: "'+entry.scope+'"','agent_keys: '+agentKeys,'competency_id: "'+entry.competencyId+'"',
      'prompt_id: "'+entry.promptId+'"',"---","","Approved skill body."
    ].join("\n"),
    [entry.promptPath]:[
      "---",'id: "'+entry.promptId+'"','kind: "agent-prompt"','version: "1.0.0"','status: "active"',
      'scope: "'+entry.scope+'"','agent_keys: '+agentKeys,'competency_id: "'+entry.competencyId+'"',
      'skill_id: "'+entry.skillId+'"',"---","","Approved prompt body."
    ].join("\n")
  };
  const system=new AgentCompetencyTrainingSystem({skillPromptRegistry:registry,resourceReader:path=>resources[path]});
  const bundle=system.getApprovedRuntimeBundle(entry.agentKeys[0]);
  assert.equal(bundle.status,"ACTIVE");
  assert.equal(bundle.loaded,true);
  assert.equal(bundle.skills.length,1);
  assert.equal(bundle.prompts.length,1);
  assert.equal(bundle.skills[0].content,"Approved skill body.");
  assert.equal(bundle.prompts[0].content,"Approved prompt body.");
});

test("AgentRegistry dispatch exposes the approval-gated Skill/Prompt bundle to Agent handlers",async()=>{
  const key="game-content-qa",agent=AgentMap[key],info=AgentRegistry.agents[key];
  const capability=Object.keys(info.capabilities)[0],methodName=info.capabilities[capability],original=agent[methodName];
  agent[methodName]=payload=>payload;
  try{
    const payload=await AgentRegistry.dispatch(capability,{probe:"runtime-loader"},{agentKey:key});
    assert.equal(payload.competencyTraining.skillPromptBundle.status,"DRAFT_REVIEW_REQUIRED");
    assert.equal(payload.competencyTraining.skillPromptBundle.loaded,false);
    assert.deepEqual(payload.competencyTraining.skillPromptBundle.skills,[]);
  }finally{agent[methodName]=original;}
});
