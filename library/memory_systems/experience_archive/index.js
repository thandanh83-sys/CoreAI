import {VersionedStateStore} from "../versioned_state_store/index.js";

const RUN_STATUSES = new Set([
  "completed", "failed", "cancelled", "denied", "approval_required", "not_executable"
]);
const STEP_STATUSES = new Set(["succeeded", "failed", "skipped", "cancelled"]);
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const INTENT_PATTERN = /^[a-z0-9][a-z0-9._:-]{0,127}$/;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function assertOnlyKeys(value, allowed, label) {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      throw new TypeError(label + " contains unsupported field: " + key);
    }
  }
}

function validateId(value, label) {
  if (typeof value !== "string" || !ID_PATTERN.test(value)) {
    throw new TypeError(label + " must be an opaque identifier of at most 128 characters");
  }
  return value;
}

function validateTimestamp(value, label) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) {
    throw new TypeError(label + " must be a valid date string");
  }
  return value;
}

function validatePlaybook(value) {
  if (!isRecord(value)) throw new TypeError("playbook must be an object");
  assertOnlyKeys(value, new Set(["id", "version"]), "playbook");
  validateId(value.id, "playbook.id");
  if (typeof value.version !== "string" || !value.version.trim() || value.version.length > 64) {
    throw new TypeError("playbook.version must be a non-empty version string");
  }
  return {id: value.id, version: value.version};
}

function validateStep(step, index, maxDurationMs) {
  const label = "steps[" + index + "]";
  if (!isRecord(step)) throw new TypeError(label + " must be an object");
  assertOnlyKeys(step, new Set(["id", "capability", "status", "attempts", "durationMs"]), label);
  validateId(step.id, label + ".id");
  validateId(step.capability, label + ".capability");
  if (!STEP_STATUSES.has(step.status)) throw new TypeError(label + ".status is unsupported");
  if (!Number.isInteger(step.attempts) || step.attempts < 0 || step.attempts > 1000) {
    throw new RangeError(label + ".attempts must be an integer between 0 and 1000");
  }
  if (step.durationMs !== undefined &&
      (!Number.isFinite(step.durationMs) || step.durationMs < 0 || step.durationMs > maxDurationMs)) {
    throw new RangeError(label + ".durationMs is outside the configured bounds");
  }
  return {
    id: step.id,
    capability: step.capability,
    status: step.status,
    attempts: step.attempts,
    ...(step.durationMs === undefined ? {} : {durationMs: step.durationMs})
  };
}

function validateEvaluation(value) {
  if (!isRecord(value)) throw new TypeError("evaluation must be an object");
  assertOnlyKeys(value, new Set(["evaluatorId", "passed", "score", "rubricVersion", "labels"]), "evaluation");
  validateId(value.evaluatorId, "evaluation.evaluatorId");
  if (typeof value.passed !== "boolean") throw new TypeError("evaluation.passed must be boolean");
  if (value.score !== undefined &&
      (typeof value.score !== "number" || !Number.isFinite(value.score) || value.score < 0 || value.score > 1)) {
    throw new RangeError("evaluation.score must be between 0 and 1");
  }
  if (value.rubricVersion !== undefined &&
      (typeof value.rubricVersion !== "string" || !value.rubricVersion.trim() || value.rubricVersion.length > 64)) {
    throw new TypeError("evaluation.rubricVersion must be a short non-empty string");
  }
  const labels = value.labels ?? [];
  if (!Array.isArray(labels) || labels.length > 20 ||
      !labels.every(label => typeof label === "string" && /^[a-z0-9][a-z0-9._:-]{0,63}$/.test(label))) {
    throw new TypeError("evaluation.labels must contain at most 20 short normalized labels");
  }
  return {
    evaluatorId: value.evaluatorId,
    passed: value.passed,
    ...(value.score === undefined ? {} : {score: value.score}),
    ...(value.rubricVersion === undefined ? {} : {rubricVersion: value.rubricVersion}),
    labels: [...new Set(labels)]
  };
}

function normalizeEntry(entry, {maxSteps, maxArtifactRefs, maxDurationMs, clock}) {
  if (!isRecord(entry)) throw new TypeError("experience record must be an object");
  assertOnlyKeys(entry, new Set([
    "runId", "taskId", "scopeId", "intent", "status", "createdAt",
    "playbook", "steps", "evaluation", "artifactRefs"
  ]), "experience record");

  const runId = validateId(entry.runId, "runId");
  const taskId = validateId(entry.taskId, "taskId");
  const scopeId = validateId(entry.scopeId, "scopeId");
  if (typeof entry.intent !== "string" || !INTENT_PATTERN.test(entry.intent)) {
    throw new TypeError("intent must be a normalized intent identifier");
  }
  if (!RUN_STATUSES.has(entry.status)) throw new TypeError("Unsupported run status");

  const createdAt = validateTimestamp(entry.createdAt ?? clock().toISOString(), "createdAt");
  const steps = entry.steps ?? [];
  if (!Array.isArray(steps) || steps.length > maxSteps) {
    throw new RangeError("steps must be an array within the configured limit");
  }
  const normalizedSteps = steps.map((step, index) => validateStep(step, index, maxDurationMs));
  const stepIds = normalizedSteps.map(step => step.id);
  if (new Set(stepIds).size !== stepIds.length) throw new Error("step IDs must be unique within a run");

  const artifactRefs = entry.artifactRefs ?? [];
  if (!Array.isArray(artifactRefs) || artifactRefs.length > maxArtifactRefs) {
    throw new RangeError("artifactRefs must be an array within the configured limit");
  }
  const normalizedRefs = artifactRefs.map((ref, index) => validateId(ref, "artifactRefs[" + index + "]"));
  if (new Set(normalizedRefs).size !== normalizedRefs.length) {
    throw new Error("artifactRefs must be unique within a run");
  }

  return {
    runId,
    taskId,
    scopeId,
    intent: entry.intent,
    status: entry.status,
    createdAt,
    ...(entry.playbook === undefined ? {} : {playbook: validatePlaybook(entry.playbook)}),
    steps: normalizedSteps,
    ...(entry.evaluation === undefined ? {} : {evaluation: validateEvaluation(entry.evaluation)}),
    artifactRefs: normalizedRefs
  };
}

function isValidStoredState(data) {
  if (!isRecord(data) || !Array.isArray(data.records)) return false;
  const seen = new Set();
  return data.records.every(record => {
    if (!isRecord(record) ||
        typeof record.runId !== "string" ||
        typeof record.scopeId !== "string" ||
        !RUN_STATUSES.has(record.status) ||
        typeof record.createdAt !== "string" ||
        !Array.isArray(record.steps) ||
        !Array.isArray(record.artifactRefs)) return false;
    const key = record.scopeId + "\u0000" + record.runId;
    if (seen.has(key)) return false;
    seen.add(key);
    try {
      const normalized = normalizeEntry(record, {
        maxSteps: 1000,
        maxArtifactRefs: 100,
        maxDurationMs: Number.MAX_SAFE_INTEGER,
        clock: () => new Date(record.createdAt)
      });
      return JSON.stringify(normalized) === JSON.stringify(record);
    } catch {
      return false;
    }
  });
}

/**
 * Bounded local archive of execution metadata and evaluation outcomes.
 *
 * Raw prompts, user inputs, model outputs, secrets and free-form error strings
 * are deliberately not accepted. Optional artifactRefs are opaque IDs managed
 * by another storage layer; this component does not dereference them.
 *
 * Every read/delete operation requires the caller's trusted scopeId. A shared
 * multi-tenant deployment still needs an authenticated host to bind that
 * scope to a verified principal.
 */
export class ExperienceArchive {
  constructor({
    filePath,
    maxRecords = 1000,
    maxSteps = 100,
    maxArtifactRefs = 20,
    maxDurationMs = 86_400_000,
    clock = () => new Date()
  } = {}) {
    if (!Number.isInteger(maxRecords) || maxRecords < 1 || maxRecords > 100_000) {
      throw new RangeError("maxRecords must be an integer between 1 and 100000");
    }
    if (!Number.isInteger(maxSteps) || maxSteps < 0 || maxSteps > 1000) {
      throw new RangeError("maxSteps must be an integer between 0 and 1000");
    }
    if (!Number.isInteger(maxArtifactRefs) || maxArtifactRefs < 0 || maxArtifactRefs > 100) {
      throw new RangeError("maxArtifactRefs must be an integer between 0 and 100");
    }
    if (!Number.isSafeInteger(maxDurationMs) || maxDurationMs < 0) {
      throw new RangeError("maxDurationMs must be a non-negative safe integer");
    }
    if (typeof clock !== "function") throw new TypeError("clock must be a function");

    this.maxRecords = maxRecords;
    this.maxSteps = maxSteps;
    this.maxArtifactRefs = maxArtifactRefs;
    this.maxDurationMs = maxDurationMs;
    this.clock = clock;
    this.store = new VersionedStateStore({
      filePath,
      schemaVersion: 1,
      defaultData: {records: []},
      validate: isValidStoredState
    });
    this.queue = Promise.resolve();
  }

  async list({scopeId, limit = Math.min(50, this.maxRecords)} = {}) {
    validateId(scopeId, "scopeId");
    if (!Number.isInteger(limit) || limit < 1 || limit > this.maxRecords) {
      throw new RangeError("limit must be between 1 and maxRecords");
    }
    await this.queue;
    const loaded = await this.store.load();
    return loaded.data.records
      .filter(record => record.scopeId === scopeId)
      .slice(-limit)
      .reverse()
      .map(record => structuredClone(record));
  }

  async get(runId, {scopeId} = {}) {
    validateId(scopeId, "scopeId");
    validateId(runId, "runId");
    await this.queue;
    const loaded = await this.store.load();
    const record = loaded.data.records.find(item => item.scopeId === scopeId && item.runId === runId);
    return record ? structuredClone(record) : null;
  }

  async query({
    scopeId,
    status,
    intent,
    playbookId,
    capability,
    since,
    until,
    limit = Math.min(50, this.maxRecords)
  } = {}) {
    validateId(scopeId, "scopeId");
    if (status !== undefined && !RUN_STATUSES.has(status)) throw new TypeError("Unsupported status filter");
    if (intent !== undefined && (typeof intent !== "string" || !INTENT_PATTERN.test(intent))) {
      throw new TypeError("intent filter must be a normalized intent identifier");
    }
    if (playbookId !== undefined) validateId(playbookId, "playbookId");
    if (capability !== undefined) validateId(capability, "capability");
    if (!Number.isInteger(limit) || limit < 1 || limit > this.maxRecords) {
      throw new RangeError("limit must be between 1 and maxRecords");
    }
    const after = since === undefined ? null : Date.parse(validateTimestamp(since, "since"));
    const before = until === undefined ? null : Date.parse(validateTimestamp(until, "until"));
    if (after !== null && before !== null && after > before) throw new RangeError("since must not be later than until");

    await this.queue;
    const loaded = await this.store.load();
    return loaded.data.records
      .filter(record => {
        if (record.scopeId !== scopeId) return false;
        if (status && record.status !== status) return false;
        if (intent && record.intent !== intent) return false;
        if (playbookId && record.playbook?.id !== playbookId) return false;
        if (capability && !record.steps.some(step => step.capability === capability)) return false;
        const timestamp = Date.parse(record.createdAt);
        if (after !== null && timestamp < after) return false;
        if (before !== null && timestamp > before) return false;
        return true;
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit)
      .map(record => structuredClone(record));
  }

  record(input = {}) {
    const operation = async () => {
      const record = normalizeEntry(input, {
        maxSteps: this.maxSteps,
        maxArtifactRefs: this.maxArtifactRefs,
        maxDurationMs: this.maxDurationMs,
        clock: this.clock
      });
      const loaded = await this.store.load();
      const duplicate = loaded.data.records.some(item =>
        item.scopeId === record.scopeId && item.runId === record.runId
      );
      if (duplicate) throw new Error("runId already exists in this scope");

      const records = [...loaded.data.records, record].slice(-this.maxRecords);
      await this.store.save({records});
      return {
        recorded: true,
        runId: record.runId,
        scopeId: record.scopeId,
        retainedRecords: records.length
      };
    };
    const result = this.queue.then(operation);
    this.queue = result.catch(() => {});
    return result;
  }

  delete(runId, {scopeId} = {}) {
    const operation = async () => {
      validateId(scopeId, "scopeId");
      validateId(runId, "runId");
      const loaded = await this.store.load();
      const records = loaded.data.records.filter(item =>
        !(item.scopeId === scopeId && item.runId === runId)
      );
      const deleted = records.length !== loaded.data.records.length;
      if (deleted) await this.store.save({records});
      return {deleted, runId, scopeId};
    };
    const result = this.queue.then(operation);
    this.queue = result.catch(() => {});
    return result;
  }

  clearScope(scopeId) {
    const operation = async () => {
      validateId(scopeId, "scopeId");
      const loaded = await this.store.load();
      const records = loaded.data.records.filter(item => item.scopeId !== scopeId);
      const deletedCount = loaded.data.records.length - records.length;
      if (deletedCount) await this.store.save({records});
      return {deletedCount, scopeId};
    };
    const result = this.queue.then(operation);
    this.queue = result.catch(() => {});
    return result;
  }

  async stats({scopeId} = {}) {
    validateId(scopeId, "scopeId");
    await this.queue;
    const loaded = await this.store.load();
    const records = loaded.data.records.filter(item => item.scopeId === scopeId);
    const timestamps = records.map(item => Date.parse(item.createdAt));
    return {
      count: records.length,
      completed: records.filter(item => item.status === "completed").length,
      failed: records.filter(item => item.status === "failed").length,
      evaluated: records.filter(item => item.evaluation !== undefined).length,
      oldestAt: records.length ? new Date(Math.min(...timestamps)).toISOString() : null,
      newestAt: records.length ? new Date(Math.max(...timestamps)).toISOString() : null
    };
  }
}

export default ExperienceArchive;
