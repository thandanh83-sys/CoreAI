import {createHash} from "node:crypto";

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const INTENT_PATTERN = /^[a-z0-9][a-z0-9._:-]{0,127}$/;

function validateId(value, label) {
  if (typeof value !== "string" || !ID_PATTERN.test(value)) {
    throw new TypeError(label + " must be an opaque identifier");
  }
  return value;
}

function candidateId(intent, capabilities) {
  const digest = createHash("sha256")
    .update(JSON.stringify([intent, capabilities]))
    .digest("hex")
    .slice(0, 16);
  return "skill-proposal-" + digest;
}

/**
 * Proposal-only miner for recurring, evaluated execution patterns.
 *
 * SkillForge does not generate source code, construct executable playbooks,
 * write manifests, modify the component registry or publish skills. It only
 * emits reviewable evidence-backed ordered capability patterns.
 */
export class SkillForge {
  constructor({
    archive,
    minSuccessfulRuns = 3,
    minDistinctTasks = 3,
    maxSourceRuns = 1000
  } = {}) {
    if (!archive || typeof archive.query !== "function") {
      throw new TypeError("archive must implement query()");
    }
    if (!Number.isInteger(minSuccessfulRuns) || minSuccessfulRuns < 2 || minSuccessfulRuns > 1000) {
      throw new RangeError("minSuccessfulRuns must be between 2 and 1000");
    }
    if (!Number.isInteger(minDistinctTasks) || minDistinctTasks < 2 || minDistinctTasks > 1000) {
      throw new RangeError("minDistinctTasks must be between 2 and 1000");
    }
    if (!Number.isInteger(maxSourceRuns) || maxSourceRuns < minSuccessfulRuns || maxSourceRuns > 100_000) {
      throw new RangeError("maxSourceRuns must be between minSuccessfulRuns and 100000");
    }

    this.archive = archive;
    this.minSuccessfulRuns = minSuccessfulRuns;
    this.minDistinctTasks = minDistinctTasks;
    this.maxSourceRuns = maxSourceRuns;
  }

  async propose({scopeId, intent, limit = 20} = {}) {
    validateId(scopeId, "scopeId");
    if (intent !== undefined && (typeof intent !== "string" || !INTENT_PATTERN.test(intent))) {
      throw new TypeError("intent must be a normalized intent identifier");
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new RangeError("limit must be between 1 and 100");
    }

    const archiveLimit = Number.isInteger(this.archive.maxRecords)
      ? Math.min(this.maxSourceRuns, this.archive.maxRecords)
      : this.maxSourceRuns;
    const records = await this.archive.query({
      scopeId,
      ...(intent === undefined ? {} : {intent}),
      limit: archiveLimit
    });

    if (!Array.isArray(records)) throw new TypeError("archive.query() must return an array");

    const groups = new Map();
    for (const record of records) {
      if (!record || record.scopeId !== scopeId ||
          record.status !== "completed" ||
          record.evaluation?.passed !== true ||
          !Array.isArray(record.steps) ||
          record.steps.length === 0 ||
          !record.steps.every(step =>
            step && step.status === "succeeded" &&
            typeof step.capability === "string" && ID_PATTERN.test(step.capability)
          ) ||
          typeof record.intent !== "string" || !INTENT_PATTERN.test(record.intent) ||
          typeof record.runId !== "string" || !ID_PATTERN.test(record.runId) ||
          typeof record.taskId !== "string" || !ID_PATTERN.test(record.taskId) ||
          typeof record.createdAt !== "string" || !Number.isFinite(Date.parse(record.createdAt))) {
        continue;
      }

      const orderedCapabilities = record.steps.map(step => step.capability);
      const key = JSON.stringify([record.intent, orderedCapabilities]);
      if (!groups.has(key)) {
        groups.set(key, {
          intent: record.intent,
          orderedCapabilities,
          runs: new Map(),
          taskIds: new Set(),
          evaluatorIds: new Set(),
          rubricVersions: new Set(),
          scores: [],
          timestamps: []
        });
      }

      const group = groups.get(key);
      if (group.runs.has(record.runId)) continue;
      group.runs.set(record.runId, record.taskId);
      group.taskIds.add(record.taskId);
      if (typeof record.evaluation.evaluatorId === "string") {
        group.evaluatorIds.add(record.evaluation.evaluatorId);
      }
      if (typeof record.evaluation.rubricVersion === "string") {
        group.rubricVersions.add(record.evaluation.rubricVersion);
      }
      if (typeof record.evaluation.score === "number" &&
          Number.isFinite(record.evaluation.score) &&
          record.evaluation.score >= 0 && record.evaluation.score <= 1) {
        group.scores.push(record.evaluation.score);
      }
      group.timestamps.push(Date.parse(record.createdAt));
    }

    const proposals = [];
    for (const group of groups.values()) {
      if (group.runs.size < this.minSuccessfulRuns ||
          group.taskIds.size < this.minDistinctTasks) continue;

      const sourceRunIds = [...group.runs.keys()].sort();
      const sortedTimestamps = [...group.timestamps].sort((a, b) => a - b);
      const meanScore = group.scores.length
        ? group.scores.reduce((sum, score) => sum + score, 0) / group.scores.length
        : null;

      proposals.push({
        proposalId: candidateId(group.intent, group.orderedCapabilities),
        formatVersion: 1,
        type: "ordered-capability-sequence",
        status: "draft",
        scopeId,
        intent: group.intent,
        orderedCapabilities: [...group.orderedCapabilities],
        evidence: {
          successfulEvaluatedRuns: group.runs.size,
          distinctTasks: group.taskIds.size,
          evaluatorIds: [...group.evaluatorIds].sort(),
          rubricVersions: [...group.rubricVersions].sort(),
          meanEvaluationScore: meanScore,
          firstObservedAt: new Date(sortedTimestamps[0]).toISOString(),
          lastObservedAt: new Date(sortedTimestamps.at(-1)).toISOString(),
          sourceRunIds
        },
        governance: {
          requiresHumanReview: true,
          executable: false,
          autoPublish: false,
          registryWrite: false
        }
      });
    }

    return proposals
      .sort((a, b) =>
        b.evidence.successfulEvaluatedRuns - a.evidence.successfulEvaluatedRuns ||
        a.proposalId.localeCompare(b.proposalId)
      )
      .slice(0, limit);
  }
}

export default SkillForge;
