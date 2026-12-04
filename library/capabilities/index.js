import { createDomainExpertiseCapability } from "./domain_expertise/index.js";
import { ExpertRegistry } from "../expert_systems/index.js";
import { synthesizeEvidence } from "./synthesis/index.js";
import { buildExecutionPlan } from "./coordination/index.js";
import { InformationStore } from "./information_management/index.js";
import { analyzeCommunicationSignals } from "./psychological_understanding/index.js";
import { answerFromEvidence } from "./question_answering/index.js";
import { comprehendText } from "./reading_comprehension/index.js";
import { presentContent } from "./presentation/index.js";
import { calculateExpression } from "./calculation/index.js";

export const CAPABILITY_IDS = Object.freeze([
  "domain-expertise", "synthesis", "coordination", "information-management",
  "psychological-understanding", "question-answering", "reading-comprehension", "calculation",
  "presentation", "language", "evidence-calibration", "practical-execution"
]);

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const BCP47 = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/u;
const PROTECTED_TOKEN = /https?:\/\/[^\s]+|www\.[^\s]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\x60[^\x60]+\x60|\b[A-Z][A-Z0-9_-]{2,}\b|\b\d+(?:[.,]\d+)?(?:%|°[CF])?(?=$|[^\p{L}\p{N}_])/gu;
const FORBIDDEN_PATH_SEGMENTS = new Set(["__proto__", "prototype", "constructor"]);
const TASK_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/u;
const TIMEOUT = Symbol("capability-timeout");

function normalizeLanguageTag(value, field, allowAuto = false) {
  if (allowAuto && value === "auto") return "auto";
  if (typeof value !== "string" || !BCP47.test(value.trim())) throw new TypeError(field + " must be a valid BCP-47 language tag");
  try {
    return Intl.getCanonicalLocales(value.trim())[0];
  } catch {
    throw new TypeError(field + " is not a recognized BCP-47 language tag");
  }
}

function detectScript(text) {
  const checks = [
    ["Hangul", /\p{Script=Hangul}/u],
    ["Hiragana/Katakana", /[\p{Script=Hiragana}\p{Script=Katakana}]/u],
    ["Han", /\p{Script=Han}/u],
    ["Cyrillic", /\p{Script=Cyrillic}/u],
    ["Arabic", /\p{Script=Arabic}/u],
    ["Thai", /\p{Script=Thai}/u],
    ["Devanagari", /\p{Script=Devanagari}/u],
    ["Latin", /\p{Script=Latin}/u]
  ];
  for (const [name, pattern] of checks) if (pattern.test(text)) return name;
  return text.trim() ? "Other" : "Unknown";
}

export function analyzeLanguageTask({ text, inputLanguage = "auto", outputLanguage = "auto", preserveTokens = true } = {}) {
  if (typeof text !== "string") throw new TypeError("text must be a string");
  if (text.length > 200000) throw new RangeError("text exceeds the 200000 character limit");
  if (typeof preserveTokens !== "boolean") throw new TypeError("preserveTokens must be boolean");
  const input = normalizeLanguageTag(inputLanguage, "inputLanguage", true);
  const output = normalizeLanguageTag(outputLanguage, "outputLanguage", true);
  const vietnameseMarks = /[đĐăắằẳẵặâấầẩẫậêếềểễệôốồổỗộơớờởỡợưứừửữự]/u.test(text);
  const tokens = preserveTokens ? [...new Set(text.match(PROTECTED_TOKEN) || [])].slice(0, 200) : [];
  return {
    ok: true, capability: "language", inputLanguage: input,
    conservativeLanguageHint: input !== "auto" ? input : vietnameseMarks ? "vi" : null,
    outputLanguage: output, script: detectScript(text),
    translationRequested: input !== "auto" && output !== "auto" && input.toLowerCase() !== output.toLowerCase(),
    preserveTokens, protectedTokens: tokens,
    method: "explicit-language-tags-plus-script-hints",
    limitation: "Script detection is not full language identification; this capability does not translate text or certify fluency."
  };
}

export function calibrateEvidence({ claims = [] } = {}) {
  if (!Array.isArray(claims) || claims.length > 500) throw new TypeError("claims must be an array with at most 500 entries");
  const ids = new Set();
  const results = claims.map(claim => {
    if (!isRecord(claim) || typeof claim.id !== "string" || !claim.id.trim() ||
        typeof claim.text !== "string" || !claim.text.trim() || !Array.isArray(claim.evidence)) {
      throw new TypeError("each claim requires id, text and an evidence array");
    }
    if (ids.has(claim.id)) throw new Error("duplicate claim id: " + claim.id);
    ids.add(claim.id);
    const sourceIds = new Set();
    let supports = 0, contradicts = 0, unassessed = 0;
    const evidence = claim.evidence.map(item => {
      if (!isRecord(item) || typeof item.sourceId !== "string" || !item.sourceId.trim() ||
          !["supports", "contradicts", "not-assessed"].includes(item.assessment)) {
        throw new TypeError("evidence items require sourceId and a supported assessment label");
      }
      if (sourceIds.has(item.sourceId)) throw new Error("duplicate evidence source for claim " + claim.id);
      sourceIds.add(item.sourceId);
      if (item.assessment === "supports") supports += 1;
      else if (item.assessment === "contradicts") contradicts += 1;
      else unassessed += 1;
      return { sourceId: item.sourceId, assessment: item.assessment, reviewRef: item.reviewRef ?? null };
    });
    const status = supports > 0 && contradicts > 0 ? "conflicted"
      : supports > 0 ? "supported_by_assessed_evidence"
      : contradicts > 0 ? "contradicted_by_assessed_evidence"
      : evidence.length ? "unassessed" : "no_evidence";
    return {
      id: claim.id, text: claim.text, status, evidenceCount: evidence.length,
      assessedEvidenceCount: supports + contradicts, unassessedEvidenceCount: unassessed,
      supportingSourceCount: supports, contradictingSourceCount: contradicts,
      evidenceCoverage: evidence.length ? (supports + contradicts) / evidence.length : 0,
      evidence, verified: false
    };
  });
  return {
    ok: true, capability: "evidence-calibration", claimCount: results.length,
    conflictedClaimCount: results.filter(item => item.status === "conflicted").length,
    unassessedClaimCount: results.filter(item => ["unassessed", "no_evidence"].includes(item.status)).length,
    claims: results, method: "aggregation-of-explicit-review-labels",
    limitation: "Review labels are inputs, not independently verified truth. This capability does not infer entailment or certify claims."
  };
}

export function preparePracticalExecution({ goal, tasks = [], maxTasks = 32 } = {}) {
  if (typeof goal !== "string" || !goal.trim()) throw new TypeError("goal is required");
  if (!Array.isArray(tasks) || tasks.length === 0) throw new TypeError("tasks must be a non-empty array");
  const effects = new Set(["read", "write", "external", "device", "code"]);
  const normalized = tasks.map(task => {
    if (!isRecord(task) || typeof task.id !== "string" || !task.id.trim() ||
        typeof task.capability !== "string" || !task.capability.trim() || !effects.has(task.effect)) {
      throw new TypeError("each task requires id, capability and a supported effect");
    }
    return {
      id: task.id, dependsOn: task.dependsOn ?? [], capability: task.capability, effect: task.effect,
      authorization: task.effect === "read" ? "host_scope_check_required" : "host_authorization_and_action_specific_approval_required"
    };
  });
  const plan = buildExecutionPlan({ tasks: normalized, maxTasks });
  return {
    ok: true, capability: "practical-execution", goal: goal.trim(),
    tasks: normalized.map(task => ({ ...task, status: "prepared_not_executed" })),
    layers: plan.layers, totalTasks: normalized.length,
    requiresHostAuthorization: normalized.some(task => task.effect !== "read"),
    requiresActionSpecificApproval: normalized.some(task => task.effect !== "read"),
    executionPerformed: false, externalSideEffectsPerformed: false,
    executionBoundary: "Only HostAgent with host-injected handlers may execute an approved action. This capability only prepares and validates a plan."
  };
}

function validateCapabilityTask(task, index) {
  if (!isRecord(task) || typeof task.id !== "string" || !TASK_ID.test(task.id) ||
      typeof task.capability !== "string" || !task.capability.trim() || !isRecord(task.input ?? {})) {
    throw new TypeError("task " + index + " requires a normalized id, capability and object input");
  }
  const dependsOn = task.dependsOn ?? [];
  if (!Array.isArray(dependsOn) || dependsOn.some(id => typeof id !== "string" || !TASK_ID.test(id))) {
    throw new TypeError("task " + task.id + " has invalid dependsOn");
  }
  const bindings = task.bindings ?? {};
  if (!isRecord(bindings)) throw new TypeError("task " + task.id + " bindings must be an object");
  for (const [target, binding] of Object.entries(bindings)) {
    const targetPath = target.split(".");
    if (!target || targetPath.some(part => !part || FORBIDDEN_PATH_SEGMENTS.has(part)) ||
        !isRecord(binding) || typeof binding.from !== "string" || !TASK_ID.test(binding.from) ||
        typeof binding.path !== "string") throw new TypeError("task " + task.id + " has an invalid binding");
    const sourcePath = binding.path ? binding.path.split(".") : [];
    if (sourcePath.some(part => !part || FORBIDDEN_PATH_SEGMENTS.has(part))) throw new TypeError("task " + task.id + " has an unsafe source path");
    if (!dependsOn.includes(binding.from)) throw new Error("task " + task.id + " must depend on binding source " + binding.from);
  }
  return { ...task, input: structuredClone(task.input ?? {}), dependsOn: [...new Set(dependsOn)], bindings };
}

function readBoundPath(value, path) {
  let current = value;
  for (const segment of path ? path.split(".") : []) {
    if ((!isRecord(current) && !Array.isArray(current)) || !Object.prototype.hasOwnProperty.call(current, segment)) return undefined;
    current = current[segment];
  }
  return current;
}

function writeBoundPath(target, path, value) {
  const parts = path.split(".");
  let current = target;
  for (const segment of parts.slice(0, -1)) {
    if (!Object.prototype.hasOwnProperty.call(current, segment)) current[segment] = {};
    if (!isRecord(current[segment])) throw new TypeError("binding target path collides with a non-object value");
    current = current[segment];
  }
  current[parts.at(-1)] = structuredClone(value);
}

function buildBoundInput(task, outcomes) {
  const input = structuredClone(task.input);
  for (const [targetPath, binding] of Object.entries(task.bindings)) {
    const value = readBoundPath(outcomes.get(binding.from)?.result, binding.path);
    if (value === undefined) throw new Error("binding source path is unavailable: " + binding.from + "." + binding.path);
    writeBoundPath(input, targetPath, value);
  }
  return input;
}

async function executeWithinBudget(operation, { timeoutMs, signal, onTimeout }) {
  if (signal?.aborted) return { kind: "cancelled" };
  let timer;
  let abortListener;
  const timeoutPromise = new Promise(resolve => {
    timer = setTimeout(() => { onTimeout(); resolve(TIMEOUT); }, timeoutMs);
  });
  const cancelPromise = signal ? new Promise(resolve => {
    abortListener = () => resolve({ kind: "cancelled" });
    signal.addEventListener("abort", abortListener, { once: true });
    if (signal.aborted) abortListener();
  }) : null;
  const operationPromise = Promise.resolve().then(operation);
  operationPromise.catch(() => {});
  try {
    const raced = await Promise.race([operationPromise, timeoutPromise, ...(cancelPromise ? [cancelPromise] : [])]);
    return raced === TIMEOUT ? { kind: "timeout" }
      : raced?.kind === "cancelled" ? raced : { kind: "result", value: raced };
  } finally {
    clearTimeout(timer);
    if (signal && abortListener) signal.removeEventListener("abort", abortListener);
  }
}

/**
 * Executes only registered capability handlers in a bounded DAG. It does not grant
 * authority to external tools; side effects remain behind the trusted HostAgent.
 */
export class CapabilityRuntime {
  constructor({ registry = null, maxTasks = 32, maxConcurrency = 4, timeoutMs = 15000 } = {}) {
    if (!Number.isInteger(maxTasks) || maxTasks < 1 || maxTasks > 128) throw new RangeError("maxTasks must be 1..128");
    if (!Number.isInteger(maxConcurrency) || maxConcurrency < 1 || maxConcurrency > 16) throw new RangeError("maxConcurrency must be 1..16");
    if (!Number.isInteger(timeoutMs) || timeoutMs < 10 || timeoutMs > 120000) throw new RangeError("timeoutMs must be 10..120000");
    this.registry = registry || createCapabilityRegistry();
    if (!this.registry || typeof this.registry.execute !== "function" || typeof this.registry.list !== "function") {
      throw new TypeError("registry must implement execute() and list()");
    }
    this.maxTasks = maxTasks;
    this.maxConcurrency = maxConcurrency;
    this.timeoutMs = timeoutMs;
  }

  getStatus() {
    const capabilities = this.registry.list();
    if (!Array.isArray(capabilities)) throw new TypeError("capability registry list() must return an array");
    return {
      ready: true, total: capabilities.length,
      available: capabilities.filter(item => item.available === true).length,
      capabilities, orchestration: "bounded-dependency-dag",
      executionBoundary: "HostAgent owns external, write, device and code-execution actions."
    };
  }

  async run(inputTasks, { requestId = null, signal = null, maxConcurrency = this.maxConcurrency,
    timeoutMs = this.timeoutMs, stopOnError = false, context = {} } = {}) {
    if (!Array.isArray(inputTasks) || inputTasks.length === 0) throw new TypeError("tasks must be a non-empty array");
    if (inputTasks.length > this.maxTasks) throw new RangeError("task count exceeds maxTasks");
    if (!Number.isInteger(maxConcurrency) || maxConcurrency < 1 || maxConcurrency > this.maxConcurrency) throw new RangeError("maxConcurrency exceeds configured budget");
    if (!Number.isInteger(timeoutMs) || timeoutMs < 10 || timeoutMs > this.timeoutMs) throw new RangeError("timeoutMs exceeds configured budget");
    if (typeof stopOnError !== "boolean") throw new TypeError("stopOnError must be boolean");
    if (signal !== null && (typeof signal !== "object" || typeof signal.aborted !== "boolean" ||
        typeof signal.addEventListener !== "function" || typeof signal.removeEventListener !== "function")) {
      throw new TypeError("signal must be an AbortSignal or null");
    }
    if (!isRecord(context)) throw new TypeError("context must be an object");

    const tasks = inputTasks.map(validateCapabilityTask);
    const byId = new Map(tasks.map(task => [task.id, task]));
    const { layers } = buildExecutionPlan({ tasks: tasks.map(task => ({ id: task.id, dependsOn: task.dependsOn })), maxTasks: this.maxTasks });
    const outcomes = new Map();
    let halted = false;

    const executeOne = async task => {
      const failedDependency = task.dependsOn.find(id => outcomes.get(id)?.status !== "completed");
      if (failedDependency) {
        outcomes.set(task.id, { taskId: task.id, capability: task.capability, status: "blocked", code: "DEPENDENCY_NOT_COMPLETED", blockedBy: failedDependency });
        return;
      }
      if (signal?.aborted) {
        outcomes.set(task.id, { taskId: task.id, capability: task.capability, status: "cancelled", code: "REQUEST_CANCELLED" });
        return;
      }
      let capabilityInput;
      try {
        capabilityInput = buildBoundInput(task, outcomes);
      } catch (error) {
        outcomes.set(task.id, { taskId: task.id, capability: task.capability, status: "failed", code: "INPUT_BINDING_FAILED",
          message: error instanceof Error ? error.message : String(error) });
        return;
      }
      const controller = new AbortController();
      const propagateAbort = () => controller.abort(signal?.reason);
      if (signal) {
        if (signal.aborted) propagateAbort();
        else signal.addEventListener("abort", propagateAbort, { once: true });
      }
      let budget;
      try {
        budget = await executeWithinBudget(
          () => this.registry.execute(task.capability, capabilityInput, { requestId, taskId: task.id, signal: controller.signal, context }),
          { timeoutMs, signal, onTimeout: () => controller.abort(new Error("CAPABILITY_TIMEOUT")) }
        );
      } catch (error) {
        if (signal) signal.removeEventListener("abort", propagateAbort);
        outcomes.set(task.id, { taskId: task.id, capability: task.capability, status: "failed", code: "CAPABILITY_EXECUTION_FAILED",
          message: error instanceof Error ? error.message : String(error) });
        return;
      }
      if (signal) signal.removeEventListener("abort", propagateAbort);
      if (budget.kind === "cancelled") {
        outcomes.set(task.id, { taskId: task.id, capability: task.capability, status: "cancelled", code: "REQUEST_CANCELLED" });
        return;
      }
      if (budget.kind === "timeout") {
        outcomes.set(task.id, { taskId: task.id, capability: task.capability, status: "timed_out", code: "CAPABILITY_TIMEOUT" });
        return;
      }
      const result = budget.value;
      const status = result?.ok === false
        ? result.status === "unavailable" ? "unavailable" : result.status === "cancelled" ? "cancelled" : "failed"
        : "completed";
      outcomes.set(task.id, { taskId: task.id, capability: task.capability, status,
        ...(status === "completed" ? { result } : { result, code: result?.code || "CAPABILITY_FAILED" }) });
    };

    for (const layer of layers) {
      if (halted) {
        for (const id of layer) outcomes.set(id, { taskId: id, capability: byId.get(id).capability, status: "skipped", code: "STOP_ON_ERROR" });
        continue;
      }
      let cursor = 0;
      const worker = async () => {
        while (cursor < layer.length) await executeOne(byId.get(layer[cursor++]));
      };
      await Promise.all(Array.from({ length: Math.min(maxConcurrency, layer.length) }, worker));
      if (stopOnError && layer.some(id => outcomes.get(id)?.status !== "completed")) halted = true;
    }
    const results = tasks.map(task => outcomes.get(task.id) || { taskId: task.id, capability: task.capability, status: "skipped", code: "NOT_SCHEDULED" });
    const completed = results.filter(item => item.status === "completed").length;
    const failed = results.length - completed;
    return {
      ok: failed === 0,
      status: failed === 0 ? "completed" : completed > 0 ? "partial" : signal?.aborted ? "cancelled" : "failed",
      requestId, total: results.length, completed, failed, layers, results,
      externalSideEffectsPerformed: false
    };
  }
}

export function createCapabilityRegistry({ expertRegistry = new ExpertRegistry(), informationStore = new InformationStore() } = {}) {
  const handlers = new Map([
    ["synthesis", input => synthesizeEvidence(input)],
    ["coordination", input => buildExecutionPlan(input)],
    ["information-management", input => {
      const operation = input?.operation;
      if (operation === "put") return informationStore.put(input.record);
      if (operation === "get") return informationStore.get(input.record);
      if (operation === "search") return informationStore.search(input.record);
      if (operation === "delete") return { deleted: informationStore.delete(input.record) };
      throw new RangeError("information-management operation must be put, get, search or delete");
    }],
    ["psychological-understanding", input => analyzeCommunicationSignals(input)],
    ["question-answering", input => answerFromEvidence(input)],
    ["reading-comprehension", input => comprehendText(input)],
    ["presentation", input => presentContent(input)],
    ["calculation", input => {
      if (typeof input?.expression !== "string") throw new TypeError("calculation requires an expression string");
      return calculateExpression(input.expression);
    }],
    ["language", input => analyzeLanguageTask(input)],
    ["evidence-calibration", input => calibrateEvidence(input)],
    ["practical-execution", input => preparePracticalExecution(input)]
  ]);
  const expertCapability = createDomainExpertiseCapability({ expertRegistry });
  handlers.set("domain-expertise", (input, context = {}) => expertCapability.execute({
    ...input, signal: context.signal ?? null
  }));
  return Object.freeze({
    list: () => CAPABILITY_IDS.map(id => ({ id, entityId: "capability:" + id, entityType: "capability", available: handlers.has(id) })),
    has: id => handlers.has(id),
    async execute(id, input = {}, context = {}) {
      const handler = handlers.get(id);
      if (!handler) return { ok: false, status: "unavailable", code: "CAPABILITY_NOT_BOUND", capability: id };
      return handler(input, context);
    }
  });
}

export { InformationStore };
