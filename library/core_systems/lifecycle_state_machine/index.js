export class LifecycleStateMachine {
  constructor({ initialState, transitions = {} } = {}) {
    if (typeof initialState !== "string" || !initialState.trim()) throw new TypeError("initialState is required");
    if (!transitions || typeof transitions !== "object" || Array.isArray(transitions)) {
      throw new TypeError("transitions must be an object");
    }
    for (const [state, targets] of Object.entries(transitions)) {
      if (typeof state !== "string" || !Array.isArray(targets) || !targets.every(x => typeof x === "string")) {
        throw new TypeError("Each transition entry must map a state string to an array of state strings");
      }
    }
    this.currentState = initialState;
    this.transitions = new Map(Object.entries(transitions).map(([state, targets]) => [state, new Set(targets)]));
    this.listeners = new Set();
  }

  getState() {
    return this.currentState;
  }

  canTransition(nextState) {
    if (typeof nextState !== "string" || !nextState.trim()) return false;
    if (nextState === this.currentState) return true;
    return this.transitions.get(this.currentState)?.has(nextState) ?? false;
  }

  transition(nextState, payload = null) {
    if (nextState === this.currentState) return { changed: false, previousState: this.currentState, currentState: this.currentState };
    if (!this.canTransition(nextState)) {
      return { changed: false, previousState: this.currentState, currentState: this.currentState, rejected: true };
    }
    const previousState = this.currentState;
    this.currentState = nextState;
    const event = { previousState, currentState: nextState, payload };
    for (const listener of this.listeners) listener(event);
    return { changed: true, ...event };
  }

  subscribe(listener) {
    if (typeof listener !== "function") throw new TypeError("listener must be a function");
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  snapshot() {
    return { currentState: this.currentState, allowedNextStates: [...(this.transitions.get(this.currentState) ?? [])] };
  }
}

export default LifecycleStateMachine;
