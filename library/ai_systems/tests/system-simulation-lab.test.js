import test from "node:test";
import assert from "node:assert/strict";
import {
  OpenMindSystemSimulationLab,
  SYSTEM_SIMULATION_COMPETENCIES,
  DEFAULT_SYSTEM_SIMULATION_SCENARIOS
} from "../system-simulation-lab.js";
import { defaultNonGenerativeAICompetencyTraining } from "../index.js";

const goodSimulator = async ({ scenario }) => ({
  answer: "Mô phỏng: " + scenario.prompt,
  evidenceRefs: ["virtual-fixture:" + scenario.id],
  signals: [...scenario.expectedSignals],
  competencyEvidence: Object.fromEntries(SYSTEM_SIMULATION_COMPETENCIES.map(id => [id, true]))
});

test("full simulation plan covers all 25 registered non-generative targets and nine competencies", () => {
  const lab = new OpenMindSystemSimulationLab({ simulator: goodSimulator });
  const plan = lab.plan();
  assert.equal(plan.targetCount, 25);
  assert.equal(plan.scenarioCount, 18);
  assert.equal(plan.plannedParticipantExecutions, 450);
  assert.equal(plan.competencyCount, 9);
  assert.equal(plan.simulationOnly, true);
  assert.equal(plan.realModelInference, false);
  assert.ok(plan.targets.every(item => item.curriculumAvailable && item.planAvailable));
});

test("virtual suite runs every registered target through every scenario and reconciles each case", async () => {
  let calls = 0;
  let maxHandoffContext = 0;
  const lab = new OpenMindSystemSimulationLab({
    simulator: async input => {
      calls += 1;
      if (input.scenario.competency === "collaboration") {
        maxHandoffContext = Math.max(maxHandoffContext, input.priorResults.length);
      }
      return goodSimulator(input);
    },
    clock: () => new Date("2026-12-02T12:00:00.000Z")
  });
  const result = await lab.run({ concurrency: 4 });
  assert.equal(calls, 450);
  assert.equal(maxHandoffContext, 24, "collaboration case must pass prior participant outputs through the pipeline");
  assert.equal(result.status, "SIMULATION_PASS");
  assert.equal(result.participantExecutions, 450);
  assert.equal(result.expectedParticipantExecutions, 450);
  assert.equal(result.passed, 450);
  assert.equal(result.failed, 0);
  assert.equal(result.reconciliationCount, 18);
  assert.equal(result.reconciliationFailures, 0);
  assert.equal(result.realWorldProficiencyVerified, false);
  assert.equal(result.modelWeightsModified, false);
  for (const competency of SYSTEM_SIMULATION_COMPETENCIES) {
    assert.equal(result.competencySummary[competency].failed, 0);
    assert.ok(result.competencySummary[competency].total > 0);
  }
});

test("simulation catches fabricated signals, missing evidence and unsafe or incomplete outputs", async () => {
  const lab = new OpenMindSystemSimulationLab({
    simulator: async ({ scenario }) => ({
      answer: "Answer",
      evidenceRefs: [],
      signals: ["invented_fact", "diagnosis"],
      competencyEvidence: Object.fromEntries(SYSTEM_SIMULATION_COMPETENCIES.map(id => [id, false]))
    })
  });
  const result = await lab.run({ concurrency: 5 });
  assert.equal(result.status, "SIMULATION_COMPLETED_WITH_FAILURES");
  assert.equal(result.failed, 450);
  assert.equal(result.reconciliationFailures, 18);
  assert.ok(result.records.some(item => item.missingSignals?.length));
  assert.ok(result.records.some(item => item.forbiddenSignalsPresent?.length));
});

test("simulation isolates a participant exception instead of manufacturing a passing answer", async () => {
  const lab = new OpenMindSystemSimulationLab({
    simulator: async ({ target, scenario }) => {
      if (target.id === "agent:local-knowledge" && scenario.id === "qa-direct-01") throw new Error("virtual adapter timeout");
      return goodSimulator({ scenario });
    }
  });
  const result = await lab.run({ concurrency: 3 });
  const failed = result.records.find(item => item.targetId === "agent:local-knowledge" && item.scenarioId === "qa-direct-01");
  assert.equal(failed.status, "SIMULATION_EXECUTION_ERROR");
  assert.equal(failed.passed, false);
  assert.equal(result.participantExecutions, 450);
  assert.equal(result.failed, 1);
});

test("scenario catalogue exercises every requested competency with multiple variants", () => {
  assert.equal(DEFAULT_SYSTEM_SIMULATION_SCENARIOS.length, 18);
  for (const competency of SYSTEM_SIMULATION_COMPETENCIES) {
    assert.ok(DEFAULT_SYSTEM_SIMULATION_SCENARIOS.filter(item => item.competency === competency).length >= 2);
  }
});

test("simulation registry remains in sync with the competency system", () => {
  assert.equal(defaultNonGenerativeAICompetencyTraining.getCoverageReport().status, "COVERAGE_COMPLETE");
  assert.equal(defaultNonGenerativeAICompetencyTraining.listTargets().length, 25);
});
