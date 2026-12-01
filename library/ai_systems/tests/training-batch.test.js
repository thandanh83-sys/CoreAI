import test from "node:test";
import assert from "node:assert/strict";
import {
  NonGenerativeTrainingBatchSystem,
  defaultNonGenerativeTrainingBatch
} from "../training-batch.js";
import { defaultNonGenerativeAICompetencyTraining } from "../index.js";
import { defaultNonGenerativeTrainingExecution } from "../training-execution.js";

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

function syntheticApprovedDataset(id, extra = {}) {
  return {
    id,
    provenance: { source: "repository-owned synthetic CI fixture", license: "CC0-1.0" },
    approval: {
      status: "approved",
      reviewer: "automated-test-fixture",
      approvedAt: "2026-12-02T00:00:00.000Z",
      privacyReviewed: true
    },
    ...extra
  };
}

function syntheticNumericClassification(id) {
  const features = [[-2], [-1], [1], [2]];
  const labels = ["left", "left", "right", "right"];
  const holdoutFeatures = [
    [-3], [-2.9], [-2.8], [-2.7], [-2.6], [-2.5], [-2.4], [-2.3], [-2.2], [-2.1],
    [2.1], [2.2], [2.3], [2.4], [2.5], [2.6], [2.7], [2.8], [2.9], [3]
  ];
  return syntheticApprovedDataset(id, {
    train: { features, labels },
    holdout: {
      features: holdoutFeatures,
      labels: Array(10).fill("left").concat(Array(10).fill("right"))
    }
  });
}

function allNineAlgorithmFixtures() {
  const numerical = syntheticNumericClassification("numeric-classifier-ci");
  const bookCar = syntheticApprovedDataset("naive-bayes-ci", {
    train: {
      texts: ["book novel", "read story", "car engine", "drive road"],
      labels: ["book", "book", "car", "car"]
    },
    holdout: {
      texts: Array.from({ length: 20 }, (_, i) =>
        (i < 10 ? "book novel page " : "car engine road ") + i
      ),
      labels: Array(10).fill("book").concat(Array(10).fill("car"))
    }
  });
  const clusters = syntheticApprovedDataset("kmeans-ci", {
    train: { features: [[-10], [-9.5], [-9], [-8.5], [-8], [8], [8.5], [9], [9.5], [10]] },
    holdout: { features: [
      [-12], [-11.8], [-11.6], [-11.4], [-11.2], [-11], [-10.8], [-10.6], [-10.4], [-10.2],
      [10.2], [10.4], [10.6], [10.8], [11], [11.2], [11.4], [11.6], [11.8], [12]
    ]}
  });
  const ratings = [
    { userId: "seed-a", itemId: "x", rating: 5 }, { userId: "seed-a", itemId: "y", rating: 1 },
    { userId: "seed-b", itemId: "x", rating: 1 }, { userId: "seed-b", itemId: "y", rating: 5 }
  ];
  const heldOutRatings = [];
  for (let index = 0; index < 20; index += 1) {
    const groupA = index < 10;
    const userId = "cf-user-" + index;
    ratings.push({ userId, itemId: "x", rating: groupA ? 5 : 1 });
    ratings.push({ userId, itemId: "y", rating: groupA ? 1 : 5 });
    heldOutRatings.push({ userId, itemId: "c", rating: groupA ? 5 : 1 });
    heldOutRatings.push({ userId, itemId: "d", rating: groupA ? 1 : 5 });
  }
  const collaborative = syntheticApprovedDataset("collaborative-filtering-ci", {
    train: { ratings },
    holdout: { ratings: heldOutRatings }
  });
  const qLearning = syntheticApprovedDataset("q-learning-ci", {
    actions: ["good", "bad"],
    train: { seeds: Array.from({ length: 80 }, (_, i) => i + 1) },
    holdout: { seeds: Array.from({ length: 20 }, (_, i) => 100 + i) }
  });
  const gameCases = Array.from({ length: 20 }, (_, index) => ({
    kind: "plants",
    entityId: "ci-plant-" + index,
    value: { name: "CI Plant " + index, cost: 50, hp: 300, type: "producer", abilities: {} },
    expectedErrors: []
  }));
  const game = syntheticApprovedDataset("game-validator-ci", {
    holdout: { cases: gameCases },
    baselineMetrics: { fixture_pass_rate: 0.9 }
  });
  const poetry = syntheticApprovedDataset("poetry-analyzer-ci", {
    holdout: { cases: Array.from({ length: 20 }, () => ({
      text: "Bầu ơi thương lấy bí cùng",
      expected: { valid: true, coreLine: "Bầu ơi thương lấy bí cùng" }
    }))},
    baselineMetrics: { fixture_pass_rate: 0.9 }
  });
  return {
    "ai_system:naive-bayes-text-classifier": bookCar,
    "ai_system:knn-classifier": numerical,
    "ai_system:decision-tree-classifier": numerical,
    "ai_system:probability-averaging-ensemble": numerical,
    "ai_system:kmeans-clustering": clusters,
    "ai_system:collaborative-filtering-recommender": collaborative,
    "ai_system:q-learning-agent": qLearning,
    "ai_system:game-content-validator": game,
    "ai_system:vietnamese-poetry-surface-analyzer": poetry
  };
}

test("batch executes all nine registered algorithm runners against isolated synthetic CI fixtures", async () => {
  const targetIds = defaultNonGenerativeTrainingExecution.listSupportedTargets();
  const registry = {
    listTargets: () => targetIds.map(id => ({
      id: "ai_system:" + id,
      key: id,
      targetType: "non-generative-ai",
      curriculumAvailable: true
    })),
    getCoverageReport: () => ({ status: "COVERAGE_COMPLETE", coverageGaps: [] }),
    getTrainingPlan: id => ({ targetId: id, status: "READY_FOR_TEST_EXECUTION" }),
    buildTrainingGuide: id => "synthetic-guide:" + id,
    evaluateCheckpoint: () => ({ ok: true, status: "NOT_USED_FOR_ALGORITHMIC_RUNNER" })
  };
  const batch = new NonGenerativeTrainingBatchSystem({ registry });
  const result = await batch.runAll({
    datasets: allNineAlgorithmFixtures(),
    configs: {
      "ai_system:knn-classifier": { knn: { nNeighbors: 1 } },
      "ai_system:decision-tree-classifier": { decisionTree: { maxDepth: 3 } },
      "ai_system:probability-averaging-ensemble": {
        ensemble: {
          knnOptions: { nNeighbors: 1 },
          decisionTreeOptions: { maxDepth: 3 }
        }
      },
      "ai_system:kmeans-clustering": { kmeans: { nClusters: 2, seed: 11 } },
      "ai_system:collaborative-filtering-recommender": {
        positiveRatingThreshold: 4,
        recommendationK: 2
      },
      "ai_system:q-learning-agent": { episodes: 80, maxStepsPerEpisode: 2, seed: 19 }
    },
    environmentFactories: {
      "ai_system:q-learning-agent": async () => ({
        simulation: true,
        reset: async () => ({ state: "start" }),
        step: async action => ({
          nextState: "terminal",
          reward: action === "good" ? 1 : -1,
          terminated: true
        })
      })
    }
  });
  assert.equal(result.targetCount, 9);
  assert.equal(result.executedCount, 9, JSON.stringify(result.results, null, 2));
  assert.equal(result.blockedCount, 0);
  assert.equal(result.failedCount, 0);
  assert.equal(result.trainedCount, 7);
  assert.equal(result.modelWeightsModified, false);
  assert.equal(result.automaticPromotion, false);
  assert.ok(result.results.every(item => item.executed === true));
  assert.ok(result.results.every(item => item.humanReviewRequired === true));
  assert.equal(
    result.results.find(item => item.targetId === "ai_system:game-content-validator").trainingPerformed,
    false
  );
  assert.equal(
    result.results.find(item => item.targetId === "ai_system:vietnamese-poetry-surface-analyzer").trainingPerformed,
    false
  );
});
