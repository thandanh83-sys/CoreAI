const ID = /^[a-z0-9][a-z0-9._:-]{0,127}$/;

function assertId(value, label) {
  if (typeof value !== "string" || !ID.test(value)) throw new TypeError(label + " must be a normalized identifier");
  return value;
}
function normalizeList(value, label, required = false) {
  if (value === undefined && !required) return null;
  if (!Array.isArray(value) || (required && value.length === 0) || !value.every(item => typeof item === "string" && ID.test(item))) {
    throw new TypeError(label + " must be an array of normalized identifiers");
  }
  return [...new Set(value)];
}
function normalizeRule(rule, index) {
  if (!rule || typeof rule !== "object" || Array.isArray(rule)) throw new TypeError("rules[" + index + "] must be an object");
  const result = {
    id: assertId(rule.id, "rule.id"),
    scopeId: assertId(rule.scopeId, "rule.scopeId"),
    principals: normalizeList(rule.principals, "rule.principals", true),
    intents: normalizeList(rule.intents, "rule.intents"),
    capabilities: normalizeList(rule.capabilities, "rule.capabilities"),
    effect: rule.effect
  };
  if (!["allow", "deny"].includes(result.effect)) throw new TypeError("rule.effect must be allow or deny");
  return result;
}

/** Default-deny capability routing. Principal authentication remains a host responsibility. */
export class ScopeRouter {
  constructor({rules = []} = {}) {
    if (!Array.isArray(rules)) throw new TypeError("rules must be an array");
    this.rules = rules.map(normalizeRule);
    const ids = this.rules.map(rule => rule.id);
    if (new Set(ids).size !== ids.length) throw new Error("rule IDs must be unique");
  }

  route({principal, scopeId, intent, capabilities} = {}) {
    if (!principal || typeof principal !== "object" || Array.isArray(principal)) {
      return {allowed: false, status: "denied", code: "TRUSTED_PRINCIPAL_REQUIRED"};
    }
    if (typeof principal.id !== "string" || !ID.test(principal.id)) {
      return {allowed: false, status: "denied", code: "INVALID_PRINCIPAL"};
    }
    if (typeof principal.scopeId !== "string" || !ID.test(principal.scopeId)) {
      return {allowed: false, status: "denied", code: "PRINCIPAL_SCOPE_REQUIRED"};
    }
    try {
      assertId(scopeId, "scopeId");
      assertId(intent, "intent");
      capabilities = normalizeList(capabilities, "capabilities", true);
    } catch {
      return {allowed: false, status: "denied", code: "INVALID_ROUTE_REQUEST"};
    }
    if (scopeId !== principal.scopeId) return {allowed: false, status: "denied", code: "SCOPE_MISMATCH"};

    const decisions = [];
    for (const capability of capabilities) {
      const matches = this.rules.filter(rule =>
        rule.scopeId === scopeId &&
        rule.principals.includes(principal.id) &&
        (rule.intents === null || rule.intents.includes(intent)) &&
        (rule.capabilities === null || rule.capabilities.includes(capability))
      );
      const denied = matches.find(rule => rule.effect === "deny");
      if (denied) return {allowed: false, status: "denied", code: "CAPABILITY_EXPLICITLY_DENIED", deniedCapability: capability, ruleId: denied.id};
      const allowed = matches.find(rule => rule.effect === "allow");
      if (!allowed) return {allowed: false, status: "denied", code: "NO_MATCHING_ALLOW_RULE", deniedCapability: capability};
      decisions.push({capability, ruleId: allowed.id});
    }
    return {allowed: true, status: "allowed", scopeId, principalId: principal.id, intent, decisions};
  }
}
export default ScopeRouter;
