const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const stringSet = value => new Set(Array.isArray(value) ? value.filter(item => typeof item === "string") : []);

function failure(code, field, message, expected = null, actual = null) {
  return { code, field, message, expected, actual };
}

export function evaluateConditions(conditions = {}, context = {}) {
  const failures = [];
  if (!isRecord(conditions)) {
    return { matched: false, failures: [failure("invalid_conditions", "conditions", "Conditions must be an object")] };
  }
  if (!isRecord(context)) {
    return { matched: false, failures: [failure("invalid_context", "context", "Context must be an object")] };
  }

  const flags = stringSet(context.flags);
  const knowledge = stringSet(context.knowledge);

  const listRules = [
    ["allFlags", flags, "all"],
    ["anyFlags", flags, "any"],
    ["noneFlags", flags, "none"],
    ["allKnowledge", knowledge, "all"],
    ["anyKnowledge", knowledge, "any"]
  ];

  for (const [field, available, mode] of listRules) {
    if (conditions[field] === undefined) continue;
    if (!Array.isArray(conditions[field]) || !conditions[field].every(item => typeof item === "string")) {
      failures.push(failure("invalid_condition_list", field, field + " must be an array of strings"));
      continue;
    }
    const required = conditions[field];
    const matched = mode === "all"
      ? required.every(item => available.has(item))
      : mode === "any"
        ? required.length === 0 || required.some(item => available.has(item))
        : required.every(item => !available.has(item));
    if (!matched) {
      const missing = mode === "none"
        ? required.filter(item => available.has(item))
        : required.filter(item => !available.has(item));
      failures.push(failure("list_condition_failed", field, field + " condition was not satisfied", required, missing));
    }
  }

  for (const field of ["equals", "minimum", "maximum"]) {
    if (conditions[field] === undefined) continue;
    if (!isRecord(conditions[field])) {
      failures.push(failure("invalid_value_conditions", field, field + " must be an object"));
      continue;
    }
    for (const [key, expected] of Object.entries(conditions[field])) {
      const actual = context.values?.[key];
      if (field === "equals") {
        if (actual !== expected) failures.push(failure("value_mismatch", field + "." + key, "Context value does not equal the expected value", expected, actual ?? null));
      } else if (typeof actual !== "number" || !Number.isFinite(actual) || typeof expected !== "number" || !Number.isFinite(expected)) {
        failures.push(failure("invalid_numeric_value", field + "." + key, "Numeric conditions require finite numeric values", expected, actual ?? null));
      } else if (field === "minimum" && actual < expected) {
        failures.push(failure("below_minimum", field + "." + key, "Context value is below the minimum", expected, actual));
      } else if (field === "maximum" && actual > expected) {
        failures.push(failure("above_maximum", field + "." + key, "Context value is above the maximum", expected, actual));
      }
    }
  }

  if (conditions.noActiveChallenges === true) {
    const active = Number(context.activeChallenges ?? 0);
    if (!Number.isFinite(active) || active > 0) {
      failures.push(failure("active_challenges_present", "noActiveChallenges", "Active challenges must be zero", 0, Number.isFinite(active) ? active : null));
    }
  }

  return { matched: failures.length === 0, failures };
}

export function matchesConditions(conditions = {}, context = {}) {
  return evaluateConditions(conditions, context).matched;
}

export function evaluateGate(requirements = {}, context = {}) {
  const evaluation = evaluateConditions(requirements, context);
  const flags = stringSet(context?.flags);
  const knowledge = stringSet(context?.knowledge);
  const missingFlags = Array.isArray(requirements?.allFlags)
    ? requirements.allFlags.filter(flag => typeof flag === "string" && !flags.has(flag))
    : [];
  const missingKnowledge = Array.isArray(requirements?.allKnowledge)
    ? requirements.allKnowledge.filter(id => typeof id === "string" && !knowledge.has(id))
    : [];
  return {
    unlocked: evaluation.matched,
    missingFlags,
    missingKnowledge,
    failures: evaluation.failures,
    reason: evaluation.matched ? null : (requirements?.lockedMessage ?? "Requirements are not satisfied")
  };
}

export const ConditionEngine = Object.freeze({ evaluateConditions, matchesConditions, evaluateGate });
export default ConditionEngine;
