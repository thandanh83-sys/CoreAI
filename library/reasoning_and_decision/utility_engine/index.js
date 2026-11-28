const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const finite = (value) => typeof value === "number" && Number.isFinite(value);

function boundsFor(key, bounds, defaultBounds) {
  const selected = bounds?.[key] ?? defaultBounds;
  const min = finite(selected?.min) ? selected.min : 0;
  const max = finite(selected?.max) ? selected.max : 100;
  if (max < min) throw new RangeError("Metric maximum must be greater than or equal to minimum: " + key);
  return { min, max };
}

export function rankCandidates(state, goals, { defaultThreshold = 0 } = {}) {
  if (!isRecord(state)) throw new TypeError("state must be an object");
  if (!Array.isArray(goals)) throw new TypeError("goals must be an array");
  if (!finite(defaultThreshold)) throw new TypeError("defaultThreshold must be finite");

  const ranked = [];
  goals.forEach((goal, index) => {
    if (!isRecord(goal) || goal.enabled === false) return;
    const metric = typeof goal.metric === "string" ? goal.metric : goal.id;
    const action = typeof goal.action === "string" ? goal.action : goal.id;
    if (typeof metric !== "string" || typeof action !== "string") return;

    const value = state[metric];
    const threshold = goal.threshold === undefined ? defaultThreshold : goal.threshold;
    const weight = goal.weight === undefined ? 1 : goal.weight;
    const direction = goal.direction ?? "below";
    if (!finite(value) || !finite(threshold) || !finite(weight) || weight < 0) return;
    if (direction !== "below" && direction !== "above") return;

    const gap = direction === "below" ? threshold - value : value - threshold;
    const score = Math.max(0, gap) * weight;
    if (score <= 0) return;

    ranked.push({
      id: typeof goal.id === "string" ? goal.id : action,
      action,
      metric,
      value,
      threshold,
      weight,
      score,
      priority: finite(goal.priority) ? goal.priority : 0,
      _index: index
    });
  });

  ranked.sort((a, b) => b.score - a.score || b.priority - a.priority || a._index - b._index);
  return ranked.map(({ _index, ...candidate }) => candidate);
}

export function chooseAction(state, goals, options = {}) {
  const ranked = rankCandidates(state, goals, options);
  return {
    action: ranked[0]?.action ?? options.fallbackAction ?? null,
    selected: ranked[0] ?? null,
    ranked
  };
}

export function applyMetricDecay(state, ratesPerHour, elapsedSeconds, {
  offline = false,
  offlineMultiplier = 1,
  bounds = {},
  defaultBounds = { min: 0, max: 100 }
} = {}) {
  if (!isRecord(state) || !isRecord(ratesPerHour)) throw new TypeError("state and ratesPerHour must be objects");
  if (!finite(elapsedSeconds) || elapsedSeconds <= 0) return { ...state };
  if (!finite(offlineMultiplier) || offlineMultiplier < 0) throw new RangeError("offlineMultiplier must be non-negative");

  const multiplier = offline ? offlineMultiplier : 1;
  const hours = elapsedSeconds / 3600;
  const next = { ...state };
  for (const [metric, rate] of Object.entries(ratesPerHour)) {
    if (!finite(state[metric]) || !finite(rate) || rate < 0) continue;
    const { min, max } = boundsFor(metric, bounds, defaultBounds);
    next[metric] = Math.min(max, Math.max(min, state[metric] - rate * hours * multiplier));
  }
  return next;
}

export function applyMetricEffects(state, effects, {
  bounds = {},
  defaultBounds = { min: 0, max: 100 }
} = {}) {
  if (!isRecord(state) || !isRecord(effects)) throw new TypeError("state and effects must be objects");
  const next = { ...state };
  const changed = [];
  for (const [metric, delta] of Object.entries(effects)) {
    if (!finite(state[metric]) || !finite(delta)) continue;
    const { min, max } = boundsFor(metric, bounds, defaultBounds);
    const value = Math.min(max, Math.max(min, state[metric] + delta));
    if (value !== state[metric]) {
      next[metric] = value;
      changed.push({ metric, previous: state[metric], value, delta: value - state[metric] });
    }
  }
  return { state: next, changed };
}

export function capElapsedSeconds(lastSeenUnix, nowUnix, maxOfflineHours) {
  if (!finite(lastSeenUnix) || !finite(nowUnix) || !finite(maxOfflineHours)) return 0;
  if (lastSeenUnix <= 0 || nowUnix <= lastSeenUnix || maxOfflineHours <= 0) return 0;
  return Math.min(nowUnix - lastSeenUnix, maxOfflineHours * 3600);
}

export const UtilityEngine = Object.freeze({
  rankCandidates,
  chooseAction,
  applyMetricDecay,
  applyMetricEffects,
  capElapsedSeconds
});
