const normalize = value => String(value ?? "").trim().toLocaleLowerCase();
const asSet = values => new Set((values || []).map(normalize));

function validateItems(items) {
  if (!Array.isArray(items)) throw new TypeError("items must be an array");
  const ids = new Set();
  for (const [index, item] of items.entries()) {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new TypeError("items[" + index + "] must be an object");
    if (typeof item.id !== "string" || !item.id.trim()) throw new TypeError("items[" + index + "].id is required");
    if (ids.has(item.id)) throw new Error("duplicate work item id: " + item.id);
    ids.add(item.id);
    if (typeof item.identifier !== "string" || !item.identifier.trim()) throw new TypeError("items[" + index + "].identifier is required");
    if (typeof item.state !== "string" || !item.state.trim()) throw new TypeError("items[" + index + "].state is required");
    if (item.labels !== undefined && (!Array.isArray(item.labels) || !item.labels.every(x => typeof x === "string"))) throw new TypeError("items[" + index + "].labels must be an array of strings");
    if (item.blocked_by !== undefined && (!Array.isArray(item.blocked_by) || !item.blocked_by.every(x => x && typeof x === "object"))) throw new TypeError("items[" + index + "].blocked_by must be an array of blocker objects");
  }
}

function compareItems(a, b) {
  const ap = Number.isFinite(a.priority) ? a.priority : Number.MAX_SAFE_INTEGER;
  const bp = Number.isFinite(b.priority) ? b.priority : Number.MAX_SAFE_INTEGER;
  if (ap !== bp) return ap - bp;
  const at = Date.parse(a.created_at || "") || 0;
  const bt = Date.parse(b.created_at || "") || 0;
  if (at !== bt) return at - bt;
  return a.identifier.localeCompare(b.identifier);
}

export class WorkItemDispatchPlanner {
  constructor({activeStates = ["todo", "in progress"], terminalStates = ["done", "completed", "canceled", "cancelled"], requiredLabels = [], maxConcurrentAgents = 3, maxConcurrentAgentsByState = {}} = {}) {
    if (!Number.isInteger(maxConcurrentAgents) || maxConcurrentAgents < 1) throw new RangeError("maxConcurrentAgents must be a positive integer");
    if (!Array.isArray(requiredLabels) || !requiredLabels.every(x => typeof x === "string" && x.trim())) throw new TypeError("requiredLabels must contain non-empty strings");
    if (!maxConcurrentAgentsByState || typeof maxConcurrentAgentsByState !== "object" || Array.isArray(maxConcurrentAgentsByState)) throw new TypeError("maxConcurrentAgentsByState must be an object");
    for (const [state, limit] of Object.entries(maxConcurrentAgentsByState)) if (!state.trim() || !Number.isInteger(limit) || limit < 1) throw new RangeError("per-state concurrency limits must be positive integers");
    this.activeStates = asSet(activeStates);
    this.terminalStates = asSet(terminalStates);
    this.requiredLabels = asSet(requiredLabels);
    this.maxConcurrentAgents = maxConcurrentAgents;
    this.maxConcurrentAgentsByState = Object.fromEntries(Object.entries(maxConcurrentAgentsByState).map(([k, v]) => [normalize(k), v]));
  }

  plan({items, running = [], claimed = [], now = Date.now()} = {}) {
    validateItems(items);
    if (!Array.isArray(running) || !running.every(x => x && typeof x.id === "string" && typeof x.state === "string")) throw new TypeError("running must contain {id,state} objects");
    if (!Array.isArray(claimed) || !claimed.every(x => typeof x === "string")) throw new TypeError("claimed must be an array of IDs");
    if (!Number.isFinite(now)) throw new TypeError("now must be a finite timestamp");
    const runningIds = new Set(running.map(x => x.id));
    const claimedIds = new Set(claimed);
    const runningByState = new Map();
    for (const item of running) {
      const state = normalize(item.state);
      runningByState.set(state, (runningByState.get(state) || 0) + 1);
    }
    const candidates = [];
    const skipped = [];
    for (const item of items) {
      const state = normalize(item.state);
      let reason = null;
      if (runningIds.has(item.id)) reason = "already_running";
      else if (claimedIds.has(item.id)) reason = "already_claimed";
      else if (item.dispatchable !== true) reason = "not_dispatchable";
      else if (!this.activeStates.has(state)) reason = "inactive_state";
      else if (this.requiredLabels.size && ![...this.requiredLabels].every(label => asSet(item.labels).has(label))) reason = "missing_required_label";
      else if ((item.blocked_by || []).some(blocker => !this.terminalStates.has(normalize(blocker.state)))) reason = "blocked";
      else if (item.retry_at && (!Number.isFinite(Date.parse(item.retry_at)) || Date.parse(item.retry_at) > now)) reason = "retry_not_due";
      if (reason) skipped.push({id: item.id, identifier: item.identifier, reason});
      else candidates.push(item);
    }
    candidates.sort(compareItems);
    const dispatch = [];
    const nextCounts = new Map(runningByState);
    let capacity = Math.max(0, this.maxConcurrentAgents - running.length);
    for (const item of candidates) {
      if (capacity <= 0) {
        skipped.push({id: item.id, identifier: item.identifier, reason: "global_concurrency_limit"});
        continue;
      }
      const state = normalize(item.state);
      const stateLimit = this.maxConcurrentAgentsByState[state];
      const stateCount = nextCounts.get(state) || 0;
      if (stateLimit !== undefined && stateCount >= stateLimit) {
        skipped.push({id: item.id, identifier: item.identifier, reason: "state_concurrency_limit"});
        continue;
      }
      dispatch.push({id: item.id, identifier: item.identifier, state: item.state, priority: Number.isFinite(item.priority) ? item.priority : null});
      nextCounts.set(state, stateCount + 1);
      capacity -= 1;
    }
    return {dispatch, skipped, capacityRemaining: capacity, runningCount: running.length, plannedCount: dispatch.length};
  }
}

export default WorkItemDispatchPlanner;
