import { evaluateConditions } from "../../core_systems/condition_engine/index.js";

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

function evaluateOne(objective, context, resolvers) {
  const required = objective.required !== false;
  const conditions = objective.when ?? objective.conditions;
  if (conditions !== undefined) {
    const evaluation = evaluateConditions(conditions, context);
    return {
      id: objective.id,
      description: typeof objective.description === "string" ? objective.description : "",
      required,
      completed: evaluation.matched,
      status: evaluation.matched ? "completed" : required ? "pending" : "optional",
      failures: evaluation.failures
    };
  }

  const resolver = typeof objective.type === "string" ? resolvers[objective.type] : null;
  if (typeof resolver !== "function") {
    return {
      id: objective.id,
      description: typeof objective.description === "string" ? objective.description : "",
      required,
      completed: false,
      status: "unresolved",
      failures: [{ code: "missing_resolver", field: "type", message: "No condition or resolver is registered for this objective type" }]
    };
  }

  try {
    const result = resolver({ objective, context });
    const normalized = typeof result === "boolean" ? { completed: result } : result;
    if (!isRecord(normalized) || typeof normalized.completed !== "boolean") {
      throw new TypeError("Objective resolver must return a boolean or an object with a boolean completed field");
    }
    return {
      id: objective.id,
      description: typeof objective.description === "string" ? objective.description : "",
      required,
      completed: normalized.completed,
      status: normalized.completed ? "completed" : required ? "pending" : "optional",
      progress: normalized.progress ?? null,
      failures: Array.isArray(normalized.failures) ? normalized.failures : []
    };
  } catch (error) {
    return {
      id: objective.id,
      description: typeof objective.description === "string" ? objective.description : "",
      required,
      completed: false,
      status: "error",
      failures: [{ code: "resolver_error", field: "type", message: error instanceof Error ? error.message : String(error) }]
    };
  }
}

export function evaluateObjectives(objectives, context = {}, { resolvers = {} } = {}) {
  if (!Array.isArray(objectives)) throw new TypeError("objectives must be an array");
  if (!isRecord(context)) throw new TypeError("context must be an object");
  if (!isRecord(resolvers)) throw new TypeError("resolvers must be an object");

  const seen = new Set();
  const errors = [];
  const results = [];

  objectives.forEach((objective, index) => {
    if (!isRecord(objective) || typeof objective.id !== "string" || !objective.id.trim()) {
      errors.push({ index, code: "invalid_objective", message: "Each objective must be an object with a non-empty id" });
      return;
    }
    if (seen.has(objective.id)) {
      errors.push({ index, id: objective.id, code: "duplicate_objective_id", message: "Objective IDs must be unique" });
      return;
    }
    seen.add(objective.id);
    results.push(evaluateOne(objective, context, resolvers));
  });

  const required = results.filter(item => item.required);
  const requiredCompleted = required.filter(item => item.completed).length;
  const remainingRequired = required.length - requiredCompleted;

  return {
    objectives: results,
    errors,
    summary: {
      total: results.length,
      requiredTotal: required.length,
      requiredCompleted,
      remainingRequired,
      completionRatio: required.length === 0 ? 1 : requiredCompleted / required.length,
      complete: remainingRequired === 0 && errors.length === 0 && !results.some(item => item.status === "error" && item.required)
    }
  };
}

export const ObjectiveEvaluator = Object.freeze({ evaluateObjectives });
export default ObjectiveEvaluator;
