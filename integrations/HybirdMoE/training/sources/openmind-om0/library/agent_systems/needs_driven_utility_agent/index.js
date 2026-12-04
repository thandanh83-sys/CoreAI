import { StateAssessmentEngine } from "../../reasoning_and_decision/state_assessment_engine/index.js";
import {
  rankCandidates,
  chooseAction,
  applyMetricDecay,
  applyMetricEffects,
  capElapsedSeconds
} from "../../reasoning_and_decision/utility_engine/index.js";

function requirePayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new TypeError("Agent payload must be an object");
  }
  if (!payload.state || typeof payload.state !== "object" || Array.isArray(payload.state)) {
    throw new TypeError("payload.state must be an object");
  }
  return payload;
}

export const NeedsDrivenUtilityAgent = {
  agentInfo: {
    id:"agent:needs-driven-utility",
    key: "needs-driven-utility",
    name: "Needs-Driven Utility Agent",
    capabilities: {
      "rank-needs": "rankNeeds",
      "decide-next-action": "decideNextAction",
      "advance-agent-state": "advanceState",
      "apply-interaction": "applyInteraction",
      "cap-offline-time": "capOfflineTime",
      "assess-state": "assessState"
    },
    canRead: ["caller-provided-state", "caller-provided-goal-config", "caller-provided-action-config", "caller-provided-assessment-config"],
    canDelegate: [],
    intentPatterns: {
      "rank-needs": ["rank needs", "prioritize goals", "score utilities"],
      "decide-next-action": ["choose next action", "decide next action", "utility decision"],
      "advance-agent-state": ["advance agent state", "simulate metric decay", "update needs over time"],
      "apply-interaction": ["apply interaction effects", "apply action effects"],
      "cap-offline-time": ["cap offline time", "limit elapsed time"],
      "assess-state": ["assess state", "classify metric state", "assess mood"]
    }
  },

  rankNeeds(payload = {}) {
    const { state, config = {} } = requirePayload(payload);
    return rankCandidates(state, config.goals ?? [], {
      defaultThreshold: config.decisionThreshold ?? 0
    });
  },

  decideNextAction(payload = {}) {
    const { state, config = {} } = requirePayload(payload);
    return chooseAction(state, config.goals ?? [], {
      defaultThreshold: config.decisionThreshold ?? 0,
      fallbackAction: config.idleAction ?? null
    });
  },

  assessState(payload = {}) {
    const { state, config = {} } = requirePayload(payload);
    return StateAssessmentEngine.assess(state, config.stateAssessment ?? {});
  },

  advanceState(payload = {}) {
    const { state, config = {} } = requirePayload(payload);
    const next = applyMetricDecay(
      state,
      config.decayPerHour ?? {},
      payload.elapsedSeconds ?? 0,
      {
        offline: payload.offline === true,
        offlineMultiplier: config.offlineDecayMultiplier ?? 1,
        bounds: config.bounds ?? {},
        defaultBounds: config.defaultBounds ?? { min: 0, max: 100 }
      }
    );
    return next;
  },

  applyInteraction(payload = {}) {
    const { state, config = {} } = requirePayload(payload);
    const action = payload.action;
    if (typeof action !== "string" || !action) throw new TypeError("payload.action must be a non-empty string");
    const definition = config.interactions?.[action];
    if (!definition) return { applied: false, state: { ...state }, changed: [] };
    const effects = definition.effects && typeof definition.effects === "object"
      ? definition.effects
      : definition;
    const result = applyMetricEffects(state, effects, {
      bounds: config.bounds ?? {},
      defaultBounds: config.defaultBounds ?? { min: 0, max: 100 }
    });
    if (Number.isSafeInteger(payload.nowUnix) && payload.nowUnix >= 0) {
      result.state.lastInteractionUnix = payload.nowUnix;
    }
    // A configured action is valid even when all affected metrics are already at their bounds.
    return { applied: true, state: result.state, changed: result.changed };
  },

  capOfflineTime(payload = {}) {
    return capElapsedSeconds(payload.lastSeenUnix, payload.nowUnix, payload.maxOfflineHours);
  }
};

export default NeedsDrivenUtilityAgent;
