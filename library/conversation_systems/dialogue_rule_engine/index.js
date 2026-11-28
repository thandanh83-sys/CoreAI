const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const asSet = value => new Set(Array.isArray(value) ? value.filter(x => typeof x === "string") : []);

export function matchesConditions(conditions = {}, context = {}) {
  if (!isRecord(conditions) || !isRecord(context)) return false;
  const flags = asSet(context.flags);
  const knowledge = asSet(context.knowledge);
  const allFlags = Array.isArray(conditions.allFlags) ? conditions.allFlags : [];
  const anyFlags = Array.isArray(conditions.anyFlags) ? conditions.anyFlags : [];
  const noneFlags = Array.isArray(conditions.noneFlags) ? conditions.noneFlags : [];
  const allKnowledge = Array.isArray(conditions.allKnowledge) ? conditions.allKnowledge : [];
  const anyKnowledge = Array.isArray(conditions.anyKnowledge) ? conditions.anyKnowledge : [];

  if (!allFlags.every(flag => flags.has(flag))) return false;
  if (anyFlags.length && !anyFlags.some(flag => flags.has(flag))) return false;
  if (noneFlags.some(flag => flags.has(flag))) return false;
  if (!allKnowledge.every(id => knowledge.has(id))) return false;
  if (anyKnowledge.length && !anyKnowledge.some(id => knowledge.has(id))) return false;

  for (const [key, expected] of Object.entries(conditions.equals ?? {})) {
    if (!isRecord(conditions.equals) || context.values?.[key] !== expected) return false;
  }
  for (const [key, minimum] of Object.entries(conditions.minimum ?? {})) {
    const actual = context.values?.[key];
    if (typeof actual !== "number" || typeof minimum !== "number" || actual < minimum) return false;
  }
  for (const [key, maximum] of Object.entries(conditions.maximum ?? {})) {
    const actual = context.values?.[key];
    if (typeof actual !== "number" || typeof maximum !== "number" || actual > maximum) return false;
  }
  if (conditions.noActiveChallenges === true && Number(context.activeChallenges ?? 0) > 0) return false;
  if (conditions.noActiveChallenges === true && !Number.isFinite(Number(context.activeChallenges ?? 0))) return false;
  return true;
}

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

export function evaluateGate(requirements = {}, context = {}) {
  const unlocked = matchesConditions(requirements, context);
  return {
    unlocked,
    missingFlags: (requirements.allFlags ?? []).filter(flag => !asSet(context.flags).has(flag)),
    missingKnowledge: (requirements.allKnowledge ?? []).filter(id => !asSet(context.knowledge).has(id)),
    reason: unlocked ? null : (requirements.lockedMessage ?? "Requirements are not satisfied")
  };
}

export const DialogueRuleEngine = Object.freeze({ matchesConditions, selectDialogue, evaluateGate });
