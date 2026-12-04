import { makeSeededRandom } from "../shared.js";

export class QLearningAgent {
  constructor({
    actions,
    learningRate = 0.1,
    discountFactor = 0.95,
    epsilon = 0.1,
    epsilonMin = Math.min(0.01, epsilon),
    epsilonDecay = 0.995,
    seed = 42
  } = {}) {
    if (!Array.isArray(actions) || actions.length === 0 ||
        !actions.every(action => typeof action === "string" && action.length > 0) ||
        new Set(actions).size !== actions.length) {
      throw new TypeError("actions must be a non-empty array of unique strings");
    }
    if (!Number.isFinite(learningRate) || learningRate <= 0 || learningRate > 1) {
      throw new RangeError("learningRate must be in (0, 1]");
    }
    if (!Number.isFinite(discountFactor) || discountFactor < 0 || discountFactor > 1) {
      throw new RangeError("discountFactor must be in [0, 1]");
    }
    if (!Number.isFinite(epsilon) || epsilon < 0 || epsilon > 1) throw new RangeError("epsilon must be in [0, 1]");
    if (!Number.isFinite(epsilonMin) || epsilonMin < 0 || epsilonMin > epsilon) {
      throw new RangeError("epsilonMin must be in [0, epsilon]");
    }
    if (!Number.isFinite(epsilonDecay) || epsilonDecay <= 0 || epsilonDecay > 1) {
      throw new RangeError("epsilonDecay must be in (0, 1]");
    }

    this.actions = [...actions];
    this.learningRate = learningRate;
    this.discountFactor = discountFactor;
    this.epsilon = epsilon;
    this.initialEpsilon = epsilon;
    this.epsilonMin = epsilonMin;
    this.epsilonDecay = epsilonDecay;
    this.random = makeSeededRandom(seed);
    this.qTable = new Map();
    this.updates = 0;
  }

  _stateKey(state) {
    if (!(typeof state === "string" && state.length > 0) &&
        !(typeof state === "number" && Number.isFinite(state))) {
      throw new TypeError("state must be a non-empty string or finite number");
    }
    return typeof state + ":" + String(state);
  }

  _row(state, create = true) {
    const key = this._stateKey(state);
    if (!this.qTable.has(key) && create) this.qTable.set(key, new Map(this.actions.map(action => [action, 0])));
    return this.qTable.get(key) || null;
  }

  chooseAction(state, { explore = true } = {}) {
    const row = this._row(state);
    if (explore && this.random() < this.epsilon) {
      return this.actions[Math.floor(this.random() * this.actions.length)];
    }
    let bestAction = this.actions[0];
    let bestValue = row.get(bestAction);
    for (const action of this.actions.slice(1)) {
      const value = row.get(action);
      if (value > bestValue) {
        bestAction = action;
        bestValue = value;
      }
    }
    return bestAction;
  }

  update({ state, action, reward, nextState, terminated = false } = {}) {
    if (!this.actions.includes(action)) throw new RangeError("action is not in the configured action list");
    if (!Number.isFinite(reward)) throw new TypeError("reward must be finite");
    if (typeof terminated !== "boolean") throw new TypeError("terminated must be boolean");

    const current = this._row(state);
    const next = this._row(nextState);
    const oldValue = current.get(action);
    const nextBest = terminated ? 0 : Math.max(...this.actions.map(candidate => next.get(candidate)));
    const target = reward + this.discountFactor * nextBest;
    const tdError = target - oldValue;
    const newValue = oldValue + this.learningRate * tdError;
    current.set(action, newValue);
    this.updates += 1;

    return { oldValue, target, newValue, tdError, updates: this.updates };
  }

  endEpisode() {
    this.epsilon = Math.max(this.epsilonMin, this.epsilon * this.epsilonDecay);
    return this.epsilon;
  }

  qValues(state) {
    const row = this._row(state, false);
    return Object.fromEntries(this.actions.map(action => [action, row?.get(action) ?? 0]));
  }

  exportState() {
    return {
      actions: [...this.actions],
      learningRate: this.learningRate,
      discountFactor: this.discountFactor,
      epsilon: this.epsilon,
      epsilonMin: this.epsilonMin,
      epsilonDecay: this.epsilonDecay,
      updates: this.updates,
      qTable: [...this.qTable.entries()].map(([state, values]) => ({
        state,
        values: Object.fromEntries(values)
      }))
    };
  }

  importState(snapshot) {
    if (!snapshot || typeof snapshot !== "object" ||
        JSON.stringify(snapshot.actions) !== JSON.stringify(this.actions) ||
        !Array.isArray(snapshot.qTable)) {
      throw new TypeError("snapshot is incompatible with this agent");
    }
    const nextTable = new Map();
    for (const entry of snapshot.qTable) {
      if (!entry || typeof entry.state !== "string" || !entry.values || typeof entry.values !== "object") {
        throw new TypeError("snapshot contains an invalid Q-table row");
      }
      const row = new Map();
      for (const action of this.actions) {
        const value = entry.values[action];
        if (!Number.isFinite(value)) throw new TypeError("snapshot contains a non-finite Q-value");
        row.set(action, value);
      }
      nextTable.set(entry.state, row);
    }
    if (!Number.isFinite(snapshot.epsilon) || snapshot.epsilon < this.epsilonMin || snapshot.epsilon > 1) {
      throw new RangeError("snapshot epsilon is invalid");
    }
    this.qTable = nextTable;
    this.epsilon = snapshot.epsilon;
    this.updates = Number.isInteger(snapshot.updates) && snapshot.updates >= 0 ? snapshot.updates : 0;
    return this;
  }

  stats() {
    return {
      states: this.qTable.size,
      actions: this.actions.length,
      updates: this.updates,
      epsilon: this.epsilon
    };
  }
}

export default QLearningAgent;
