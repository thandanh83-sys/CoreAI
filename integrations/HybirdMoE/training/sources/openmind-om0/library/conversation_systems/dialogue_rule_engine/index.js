import { matchesConditions, evaluateGate } from "../../core_systems/condition_engine/index.js";
export { matchesConditions, evaluateGate };

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

export function selectDialogue(rules, context = {}, fallback = null) {
  if (!Array.isArray(rules)) throw new TypeError("rules must be an array");
  const ranked = rules
    .map((rule, index) => ({ rule, index }))
    .filter(({ rule }) => isRecord(rule) && typeof rule.text === "string" && rule.text.trim())
    .filter(({ rule }) => matchesConditions(rule.when ?? {}, context))
    .sort((a, b) => (Number(b.rule.priority) || 0) - (Number(a.rule.priority) || 0) || a.index - b.index);

  if (!ranked.length) return { matched: false, ruleId: null, text: fallback };
  return {
    matched: true,
    ruleId: ranked[0].rule.id ?? null,
    text: ranked[0].rule.text
  };
}

export const DialogueRuleEngine = Object.freeze({ matchesConditions, selectDialogue, evaluateGate });
