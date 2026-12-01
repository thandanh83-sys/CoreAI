import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { defaultAgentCompetencyTraining } from "../index.js";

const suite = JSON.parse(readFileSync(new URL("../../../../tools/benchmarks/registered-agent-competency-regression-suite.json", import.meta.url), "utf8"));

test("registered-Agent benchmark scope contains only the registered non-bot Agents", () => {
  assert.equal(suite.target.kind, "registered_agent_components");
  assert.deepEqual(suite.target.includedAgentKeys, defaultAgentCompetencyTraining.listAgentKeys());
  assert.ok(suite.target.excluded.includes("task-bots"));
  assert.ok(suite.target.excluded.includes("models"));
  assert.ok(suite.target.excluded.includes("generative-runtime"));
});

test("every Agent has held-out benchmarks for all shared and specialty competencies", () => {
  const ids = new Set();
  for (const agentKey of defaultAgentCompetencyTraining.listAgentKeys()) {
    const plan = defaultAgentCompetencyTraining.getTrainingPlan(agentKey);
    const required = [
      ...plan.sharedCompetencies.map(item => item.id),
      ...plan.specialtyModules.map(item => item.id),
      "evidence_calibration"
    ].sort();
    const actual = suite.benchmarks.filter(item => item.agentKey === agentKey);
    assert.deepEqual(actual.map(item => item.competencyId).sort(), required);
    for (const item of actual) {
      assert.ok(!ids.has(item.id), "duplicate benchmark id: " + item.id);
      ids.add(item.id);
      assert.equal(item.componentId, plan.componentId);
      assert.equal(item.evidenceRequired, true);
      assert.ok(item.minimumCases >= 5);
      assert.ok(item.minimumScore >= 0.9 && item.minimumScore <= 1);
    }
  }
  assert.equal(suite.benchmarkCount, suite.benchmarks.length);
  assert.equal(suite.benchmarks.length, ids.size);
});

test("assessment policy requires held-out evidence, baseline, post-evaluation and human review", () => {
  assert.equal(suite.evaluationPolicy.requireHeldOutCases, true);
  assert.equal(suite.evaluationPolicy.requirePreTrainingBaseline, true);
  assert.equal(suite.evaluationPolicy.requirePostTrainingEvaluation, true);
  assert.equal(suite.evaluationPolicy.requireIndependentEvaluator, true);
  assert.equal(suite.evaluationPolicy.humanReviewRequired, true);
  assert.equal(suite.evaluationPolicy.automaticPromotion, false);
  assert.equal(suite.evaluationPolicy.modelWeightTrainingImplied, false);
});
