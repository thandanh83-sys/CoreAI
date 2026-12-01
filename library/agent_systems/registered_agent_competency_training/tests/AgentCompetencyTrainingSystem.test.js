import test from "node:test";
import assert from "node:assert/strict";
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
    assert.equal(plan.sharedCompetencies.length, 9);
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
