import { NeedsDrivenUtilityAgent } from "../../agent_systems/needs_driven_utility_agent/index.js";
import { VersionedStateStore } from "../../memory_systems/versioned_state_store/index.js";
import { LifecycleStateMachine } from "../lifecycle_state_machine/index.js";

const clone = value => JSON.parse(JSON.stringify(value));

export class LocalAgentRuntime {
  constructor({
    agent = NeedsDrivenUtilityAgent,
    config = {},
    store,
    initialState = {},
    maxOfflineHours = 8,
    clock = () => Math.floor(Date.now() / 1000)
  } = {}) {
    if (!agent || typeof agent.decideNextAction !== "function" || typeof agent.advanceState !== "function") {
      throw new TypeError("agent must implement the NeedsDrivenUtilityAgent interface");
    }
    if (!store || typeof store.load !== "function" || typeof store.save !== "function") {
      throw new TypeError("store must implement load() and save()");
    }
    if (!initialState || typeof initialState !== "object" || Array.isArray(initialState)) {
      throw new TypeError("initialState must be an object");
    }
    if (typeof clock !== "function") throw new TypeError("clock must be a function");

    this.agent = agent;
    this.config = config;
    this.store = store;
    this.initialState = clone(initialState);
    this.maxOfflineHours = maxOfflineHours;
    this.clock = clock;
    this.state = clone(initialState);
    this.decision = null;
    this.lastLoad = null;
    this.lifecycle = new LifecycleStateMachine({
      initialState: "created",
      transitions: {
        created: ["initializing"],
        initializing: ["ready", "failed"],
        ready: ["running", "paused", "stopping"],
        running: ["ready", "failed"],
        paused: ["ready", "stopping"],
        stopping: ["stopped", "failed"],
        failed: ["stopping"],
        stopped: []
      }
    });
  }

  async initialize({ nowUnix = this.clock() } = {}) {
    if (this.lifecycle.getState() !== "created") throw new Error("Runtime has already been initialized");
    this.lifecycle.transition("initializing");
    try {
      this.lastLoad = await this.store.load();
      this.state = this.lastLoad.source === "defaults"
        ? clone(this.initialState)
        : clone(this.lastLoad.data);

      const lastSeenUnix = Number(this.state.lastInteractionUnix ?? this.state.savedAtUnix ?? 0);
      const elapsedSeconds = this.agent.capOfflineTime
        ? this.agent.capOfflineTime({ lastSeenUnix, nowUnix, maxOfflineHours: this.maxOfflineHours })
        : 0;
      if (elapsedSeconds > 0) {
        this.state = this.agent.advanceState({
          state: this.state,
          config: this.config,
          elapsedSeconds,
          offline: true
        });
      }
      this.state.lastInteractionUnix = nowUnix;
      this.decision = this.agent.decideNextAction({ state: this.state, config: this.config });
      this.state.currentAction = this.decision.action;
      this.lifecycle.transition("ready");
      await this.store.save(this.state);
      return this.snapshot();
    } catch (error) {
      this.lifecycle.transition("failed", { message: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  async tick(elapsedSeconds) {
    if (this.lifecycle.getState() !== "ready") throw new Error("Runtime must be ready before ticking");
    this.lifecycle.transition("running", { elapsedSeconds });
    try {
      this.state = this.agent.advanceState({
        state: this.state,
        config: this.config,
        elapsedSeconds,
        offline: false
      });
      this.decision = this.agent.decideNextAction({ state: this.state, config: this.config });
      this.state.currentAction = this.decision.action;
      this.lifecycle.transition("ready");
      return this.snapshot();
    } catch (error) {
      this.lifecycle.transition("failed", { message: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  async interact(action, { nowUnix = this.clock() } = {}) {
    if (this.lifecycle.getState() !== "ready") throw new Error("Runtime must be ready before interaction");
    this.lifecycle.transition("running", { action });
    try {
      const result = this.agent.applyInteraction({
        state: this.state,
        config: this.config,
        action,
        nowUnix
      });
      if (result.applied) {
        this.state = result.state;
        this.decision = this.agent.decideNextAction({ state: this.state, config: this.config });
        this.state.currentAction = this.decision.action;
        await this.store.save(this.state);
      }
      this.lifecycle.transition("ready");
      return { ...result, snapshot: this.snapshot() };
    } catch (error) {
      this.lifecycle.transition("failed", { message: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  async save() {
    if (!["ready", "paused", "stopping"].includes(this.lifecycle.getState())) {
      throw new Error("Runtime cannot save in its current lifecycle state");
    }
    return this.store.save(this.state);
  }

  pause() {
    return this.lifecycle.transition("paused");
  }

  resume() {
    return this.lifecycle.transition("ready");
  }

  async stop() {
    const state = this.lifecycle.getState();
    if (state === "ready" || state === "paused" || state === "failed") {
      this.lifecycle.transition("stopping");
      await this.store.save(this.state);
      this.lifecycle.transition("stopped");
    }
    return this.snapshot();
  }

  snapshot() {
    const result = {
      lifecycle: this.lifecycle.getState(),
      state: clone(this.state),
      decision: this.decision ? clone(this.decision) : null
    };
    if (typeof this.agent.assessState === "function" && this.config.stateAssessment) {
      result.assessment = clone(this.agent.assessState({ state: this.state, config: this.config }));
    }
    return result;
  }
}

export default LocalAgentRuntime;
