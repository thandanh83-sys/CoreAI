import { createHash } from "node:crypto";
import {
  defaultNonGenerativeAICompetencyTraining
} from "./index.js";
import {
  defaultNonGenerativeTrainingExecution
} from "./training-execution.js";

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const asShortAlgorithmId = targetId => targetId.startsWith("ai_system:")
  ? targetId.slice("ai_system:".length)
  : targetId;

function getScopedValue(source, targetId, fallback) {
  if (own(source, targetId)) return source[targetId];
  const shortId = asShortAlgorithmId(targetId);
  if (shortId !== targetId && own(source, shortId)) return source[shortId];
  return fallback;
}

function summarizeError(error) {
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, 1000);
}

/**
 * Coordinates one evidence-gated training/evaluation pass over every registered
 * non-generative AI target. It never fabricates datasets, runtime outputs,
 * approvals, scores or checkpoint evidence.
 */
export class NonGenerativeTrainingBatchSystem {
  constructor({
    registry = defaultNonGenerativeAICompetencyTraining,
    algorithmRunner = defaultNonGenerativeTrainingExecution,
    clock = () => new Date()
  } = {}) {
    if (!registry || typeof registry.listTargets !== "function" ||
        typeof registry.getCoverageReport !== "function" ||
        typeof registry.getTrainingPlan !== "function" ||
        typeof registry.buildTrainingGuide !== "function" ||
        typeof registry.evaluateCheckpoint !== "function") {
      throw new TypeError("registry must implement the non-generative competency APIs");
    }
    if (!algorithmRunner || typeof algorithmRunner.listSupportedTargets !== "function" ||
        typeof algorithmRunner.run !== "function") {
      throw new TypeError("algorithmRunner must implement listSupportedTargets() and run()");
    }
    if (typeof clock !== "function") throw new TypeError("clock must be a function");
    this.registry = registry;
    this.algorithmRunner = algorithmRunner;
    this.clock = clock;
  }

  plan() {
    const targets = this.registry.listTargets();
    const algorithmIds = new Set(
      this.algorithmRunner.listSupportedTargets().map(id => asShortAlgorithmId(String(id)))
    );
    const countsByType = {};
    const plannedTargets = targets.map(target => {
      countsByType[target.targetType] = (countsByType[target.targetType] || 0) + 1;
      return {
        targetId: target.id,
        targetType: target.targetType,
        name: target.name || target.id,
        curriculumAvailable: target.curriculumAvailable === true,
        executionKind: target.targetType === "non-generative-ai"
          ? "local_fit_or_deterministic_regression"
          : "live_runtime_execution_and_held_out_checkpoint",
        runnerSupportsTarget: target.targetType === "non-generative-ai" && (
          algorithmIds.has(asShortAlgorithmId(target.id)) ||
          (typeof target.key === "string" && algorithmIds.has(target.key))
        ),
        status: target.curriculumAvailable === true ? "READY_FOR_EVIDENCE" : "CURRICULUM_GAP"
      };
    });
    const coverage = this.registry.getCoverageReport();
    return {
      id: "openmind-non-generative-training-batch-v1",
      targetCount: plannedTargets.length,
      countsByType,
      coverageStatus: coverage.status || "UNKNOWN",
      coverageGaps: [...(coverage.coverageGaps || [])],
      targets: plannedTargets,
      generativeAIExcluded: true,
      policy: {
        approvedDatasetsRequiredForAlgorithmicRuns: true,
        liveExecutorRequiredForAgentsBotsAndExperts: true,
        humanReviewRequired: true,
        automaticPromotion: false,
        artifactPersistence: false,
        modelWeightsModifiedByThisBatchCoordinator: false
      }
    };
  }

  async runAll({
    datasets = {},
    configs = {},
    environmentFactories = {},
    behavioralExecutors = {},
    includeArtifactSnapshots = false
  } = {}) {
    for (const [name, value] of Object.entries({
      datasets, configs, environmentFactories, behavioralExecutors
    })) {
      if (!isRecord(value)) throw new TypeError(name + " must be an object keyed by target ID or target type");
    }
    if (typeof includeArtifactSnapshots !== "boolean") {
      throw new TypeError("includeArtifactSnapshots must be a boolean");
    }

    const startedAt = this.clock();
    if (!(startedAt instanceof Date) || !Number.isFinite(startedAt.getTime())) {
      throw new TypeError("clock must return a valid Date");
    }

    const plan = this.plan();
    const targetById = new Map(this.registry.listTargets().map(target => [target.id, target]));
    const results = [];

    for (const planned of plan.targets) {
      const target = targetById.get(planned.targetId);
      if (!target) {
        results.push({
          targetId: planned.targetId,
          targetType: planned.targetType,
          executed: false,
          status: "TARGET_DISAPPEARED_DURING_BATCH",
          reason: "Target was present in the plan but absent from the current registry."
        });
        continue;
      }
      if (target.curriculumAvailable !== true) {
        results.push({
          targetId: target.id,
          targetType: target.targetType,
          executed: false,
          status: "BLOCKED_CURRICULUM_GAP",
          reason: "No complete curriculum is registered for this target."
        });
        continue;
      }

      if (planned.executionKind === "local_fit_or_deterministic_regression") {
        const dataset = getScopedValue(datasets, target.id, undefined);
        if (dataset === undefined) {
          results.push({
            targetId: target.id,
            targetType: target.targetType,
            executed: false,
            status: "BLOCKED_MISSING_APPROVED_DATASET",
            reason: "Supply a provenance-recorded, approved dataset with a separate holdout split."
          });
          continue;
        }
        try {
          const run = await this.algorithmRunner.run({
            targetId: target.id,
            dataset,
            config: getScopedValue(configs, target.id, {}),
            environmentFactory: getScopedValue(environmentFactories, target.id, null),
            includeArtifactSnapshot: includeArtifactSnapshots
          });
          results.push({
            targetId: target.id,
            targetType: target.targetType,
            executed: run.ok === true,
            status: run.status || (run.ok ? "EXECUTED_PENDING_REVIEW" : "EXECUTION_REJECTED"),
            trainingPerformed: run.trainingPerformed === true,
            executionType: run.executionType || null,
            runId: run.runId || null,
            datasetId: run.datasetId || dataset.id || null,
            datasetFingerprint: run.datasetFingerprint || null,
            heldOutCases: run.heldOutCases ?? null,
            metric: run.metric || null,
            artifactFingerprint: run.artifactFingerprint || null,
            artifactPersisted: run.artifactPersisted === true,
            humanReviewRequired: run.humanReviewRequired !== false,
            automaticPromotion: false,
            modelWeightsModified: run.modelWeightsModified === true,
            note: run.note || null
          });
        } catch (error) {
          results.push({
            targetId: target.id,
            targetType: target.targetType,
            executed: false,
            status: "EXECUTION_FAILED_VALIDATION",
            reason: summarizeError(error)
          });
        }
        continue;
      }

      const executor = getScopedValue(behavioralExecutors, target.id,
        getScopedValue(behavioralExecutors, target.targetType, null));
      if (typeof executor !== "function") {
        results.push({
          targetId: target.id,
          targetType: target.targetType,
          executed: false,
          status: "BLOCKED_LIVE_EXECUTOR_REQUIRED",
          reason: "A real registered runtime executor and held-out assessment suite are required; no synthetic pass is generated."
        });
        continue;
      }

      try {
        const execution = await executor({
          target: { ...target },
          trainingPlan: this.registry.getTrainingPlan(target.id),
          trainingGuide: this.registry.buildTrainingGuide(target.id)
        });
        const report = execution?.checkpointReport || execution?.report;
        if (!isRecord(report)) {
          results.push({
            targetId: target.id,
            targetType: target.targetType,
            executed: true,
            status: "EXECUTOR_DID_NOT_RETURN_CHECKPOINT_REPORT",
            executedCases: Number.isSafeInteger(execution?.executedCases) ? execution.executedCases : null,
            modelWeightsModified: false,
            automaticPromotion: false
          });
          continue;
        }
        const checkpoint = this.registry.evaluateCheckpoint(target.id, report);
        results.push({
          targetId: target.id,
          targetType: target.targetType,
          executed: true,
          status: checkpoint.status || "CHECKPOINT_EVALUATED",
          executedCases: Number.isSafeInteger(execution?.executedCases) ? execution.executedCases : null,
          checkpoint,
          modelWeightsModified: false,
          humanReviewRequired: true,
          automaticPromotion: false
        });
      } catch (error) {
        results.push({
          targetId: target.id,
          targetType: target.targetType,
          executed: false,
          status: "BEHAVIORAL_EXECUTION_FAILED",
          reason: summarizeError(error),
          modelWeightsModified: false,
          automaticPromotion: false
        });
      }
    }

    const finishedAt = this.clock();
    if (!(finishedAt instanceof Date) || !Number.isFinite(finishedAt.getTime())) {
      throw new TypeError("clock must return a valid Date");
    }
    const executedCount = results.filter(item => item.executed).length;
    const blockedCount = results.filter(item => item.status.startsWith("BLOCKED_")).length;
    const failedCount = results.filter(item =>
      item.status.includes("FAILED") || item.status.includes("REJECTED") ||
      item.status.includes("DISAPPEARED") || item.status.includes("DID_NOT_RETURN")
    ).length;
    const trainedCount = results.filter(item => item.trainingPerformed === true).length;
    const pendingReviewCount = results.filter(item => item.humanReviewRequired === true ||
      item.status.includes("PENDING_HUMAN_REVIEW")).length;
    const batchId = createHash("sha256").update(JSON.stringify({
      startedAt: startedAt.toISOString(),
      targets: plan.targets.map(item => item.targetId),
      datasetIds: results.map(item => [item.targetId, item.datasetId || null])
    })).digest("hex").slice(0, 24);

    return {
      batchId,
      status: blockedCount === 0 && failedCount === 0
        ? "BATCH_EXECUTED_PENDING_HUMAN_REVIEW"
        : executedCount > 0 ? "BATCH_PARTIALLY_EXECUTED" : "BATCH_BLOCKED",
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      targetCount: plan.targetCount,
      executedCount,
      blockedCount,
      failedCount,
      trainedCount,
      pendingReviewCount,
      generativeAIExcluded: true,
      modelWeightsModified: false,
      artifactAutoPersisted: false,
      automaticPromotion: false,
      results
    };
  }
}

export const defaultNonGenerativeTrainingBatch = new NonGenerativeTrainingBatchSystem();
