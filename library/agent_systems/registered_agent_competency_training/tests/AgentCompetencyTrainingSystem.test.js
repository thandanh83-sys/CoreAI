import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AgentCompetencyTrainingSystem, defaultAgentCompetencyTraining } from "../index.js";

test("discovers exactly the five registered non-bot agent profiles", () => {
  assert.deepEqual(defaultAgentCompetencyTraining.listAgentKeys(), [
    "game-content-qa", "local-knowledge", "needs-driven-utility", "network-policy", "prompt-linter"
  ]);
  assert.equal(defaultAgentCompetencyTraining.getProfile("native-bot-capabilities"), null);
});

test("exposes all requested shared competencies and specialty plans", () => {
  for (const key of defaultAgentCompetencyTraining.listAgentKeys()) {
    const plan = defaultAgentCompetencyTraining.getTrainingPlan(key);
    assert.equal(plan.sharedCompetencies.length, 10);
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
    ...plan.specialtyModules.map(x => ({competencyId:x.id,passed:true,evidence:"Verified with reproducible fixture and assertion."}))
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
    assert.equal(contract.sharedCompetencyIds.length, 10);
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
