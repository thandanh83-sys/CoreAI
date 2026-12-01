import test from "node:test";
import assert from "node:assert/strict";
import {
  NonGenerativeTrainingBatchSystem,
  defaultNonGenerativeTrainingBatch
} from "../training-batch.js";
import { defaultNonGenerativeAICompetencyTraining } from "../index.js";

test("batch plan covers every registered non-generative target and excludes generative weights", () => {
  const plan = defaultNonGenerativeTrainingBatch.plan();
  assert.equal(plan.coverageStatus, "COVERAGE_COMPLETE");
  assert.equal(plan.targetCount, 25);
  assert.deepEqual(plan.countsByType, {
    "registered-agent": 6,
    "task-bot": 9,
    "non-generative-ai": 9,
    "domain-expert-network": 1
  });
  assert.equal(plan.generativeAIExcluded, true);
  assert.ok(plan.targets.every(item => item.executionKind));
  assert.equal(
    plan.targets.find(item => item.targetId === "ai_system:knn-classifier").executionKind,
    "local_fit_or_deterministic_regression"
  );
  assert.ok(plan.targets.every(item => item.curriculumAvailable));
  assert.equal(plan.policy.automaticPromotion, false);
});

test("batch refuses to invent datasets or runtime execution when inputs are missing", async () => {
  const result = await defaultNonGenerativeTrainingBatch.runAll();
  assert.equal(result.status, "BATCH_BLOCKED");
  assert.equal(result.targetCount, 25);
  assert.equal(result.executedCount, 0);
  assert.equal(result.blockedCount, 25);
  assert.equal(result.trainedCount, 0);
  assert.ok(result.results.every(item => item.executed === false));
  assert.ok(result.results.some(item => item.status === "BLOCKED_MISSING_APPROVED_DATASET"));
  assert.ok(result.results.some(item => item.status === "BLOCKED_LIVE_EXECUTOR_REQUIRED"));
  assert.equal(result.modelWeightsModified, false);
  assert.equal(result.automaticPromotion, false);
});

test("batch dispatches algorithm fitting and behavioral checkpoint execution independently", async () => {
  const calls = [];
  const registry = {
    listTargets: () => [
      { id: "ai_system:knn-classifier", targetType: "non-generative-ai", curriculumAvailable: true },
      { id: "agent:sample-agent", targetType: "registered-agent", curriculumAvailable: true }
    ],
    getCoverageReport: () => ({ status: "COVERAGE_COMPLETE", coverageGaps: [] }),
    getTrainingPlan: id => ({ targetId: id, status: "READY" }),
    buildTrainingGuide: id => "guide:" + id,
    evaluateCheckpoint: (id, report) => ({
      ok: true,
      status: report.checkpointId === "reviewed-sample"
        ? "CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW"
        : "CHECKPOINT_NOT_PASSED"
    })
  };
  const algorithmRunner = {
    listSupportedTargets: () => ["knn-classifier"],
    run: async input => {
      calls.push(input);
      return {
        ok: true,
        status: "EVALUATION_PASSED_PENDING_HUMAN_REVIEW",
        trainingPerformed: true,
        executionType: "LOCAL_MODEL_FIT_AND_HELD_OUT_EVALUATION",
        runId: "model-run-1",
        datasetId: input.dataset.id,
        datasetFingerprint: "a".repeat(64),
        heldOutCases: 20,
        metric: { name: "balanced_accuracy", candidate: 1 },
        artifactFingerprint: "b".repeat(64),
        artifactPersisted: false,
        humanReviewRequired: true,
        automaticPromotion: false,
        modelWeightsModified: false
      };
    }
  };
  const batch = new NonGenerativeTrainingBatchSystem({
    registry,
    algorithmRunner,
    clock: () => new Date("2026-12-02T12:00:00.000Z")
  });
  const result = await batch.runAll({
    datasets: { "ai_system:knn-classifier": { id: "synthetic-test-only" } },
    behavioralExecutors: {
      "agent:sample-agent": async ({ target, trainingPlan, trainingGuide }) => {
        assert.equal(target.id, "agent:sample-agent");
        assert.equal(trainingPlan.targetId, target.id);
        assert.equal(trainingGuide, "guide:agent:sample-agent");
        return {
          executedCases: 5,
          report: { checkpointId: "reviewed-sample" }
        };
      }
    }
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].targetId, "ai_system:knn-classifier");
  assert.equal(result.status, "BATCH_EXECUTED_PENDING_HUMAN_REVIEW");
  assert.equal(result.executedCount, 2);
  assert.equal(result.trainedCount, 1);
  assert.equal(result.pendingReviewCount, 2);
  assert.equal(result.results[0].artifactPersisted, false);
  assert.equal(result.results[1].status, "CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW");
  assert.equal(result.modelWeightsModified, false);
});

test("batch isolates failures and keeps other targets runnable", async () => {
  const registry = {
    listTargets: () => [
      { id: "ai_system:knn-classifier", targetType: "non-generative-ai", curriculumAvailable: true },
      { id: "agent:sample-agent", targetType: "registered-agent", curriculumAvailable: true }
    ],
    getCoverageReport: () => ({ status: "COVERAGE_COMPLETE", coverageGaps: [] }),
    getTrainingPlan: id => ({ targetId: id }),
    buildTrainingGuide: () => "guide",
    evaluateCheckpoint: () => ({ status: "CHECKPOINT_NOT_PASSED" })
  };
  const algorithmRunner = {
    listSupportedTargets: () => ["knn-classifier"],
    run: async () => { throw new Error("Training blocked: holdout is missing"); }
  };
  const batch = new NonGenerativeTrainingBatchSystem({ registry, algorithmRunner });
  const result = await batch.runAll({
    datasets: { "ai_system:knn-classifier": { id: "invalid" } },
    behavioralExecutors: {
      "agent:sample-agent": async () => ({ executedCases: 2, report: { checkpointId: "weak" } })
    }
  });
  assert.equal(result.status, "BATCH_PARTIALLY_EXECUTED");
  assert.equal(result.executedCount, 1);
  assert.equal(result.blockedCount, 0);
  assert.equal(result.failedCount, 1);
  assert.equal(result.results[0].status, "EXECUTION_FAILED_VALIDATION");
  assert.equal(result.results[1].status, "CHECKPOINT_NOT_PASSED");
});

test("registry coverage remains complete and generated checkpoint claims are not auto-promoted", () => {
  const report = defaultNonGenerativeAICompetencyTraining.getCoverageReport();
  assert.equal(report.status, "COVERAGE_COMPLETE");
  assert.equal(report.policy.humanReviewRequired, true);
  assert.equal(report.policy.automaticPromotion, false);
});
