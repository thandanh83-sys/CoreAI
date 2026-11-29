import test from "node:test";
import assert from "node:assert/strict";
import { NeedsDrivenUtilityAgent as agent } from "../index.js";
import { AgentRegistry, componentLoadReport } from "../../registry.js";

const config = {
  decisionThreshold: 48,
  idleAction: "idle",
  goals: [
    { id: "hunger", action: "eat", metric: "hunger", threshold: 48, weight: 1.2 },
    { id: "energy", action: "sleep", metric: "energy", threshold: 48, weight: 1.0 }
  ],
  decayPerHour: { hunger: 10, energy: 7 },
  offlineDecayMultiplier: 0.45,
  interactions: {
    feed: { effects: { hunger: 24 } },
    play: { effects: { fun: 14, energy: -4 } }
  }
};

test("exposes the standard CoreAI agent contract", () => {
  assert.equal(agent.agentInfo.key, "needs-driven-utility");
  for (const method of Object.values(agent.agentInfo.capabilities)) {
    assert.equal(typeof agent[method], "function");
  }
});

test("ranks goals and chooses the most urgent configured action", () => {
  const state = { hunger: 20, energy: 35 };
  assert.equal(agent.rankNeeds({ state, config })[0].action, "eat");
  assert.equal(agent.decideNextAction({ state, config }).action, "eat");
});

test("returns idle when no configured goal is urgent", () => {
  assert.equal(agent.decideNextAction({ state: { hunger: 90, energy: 80 }, config }).action, "idle");
});

test("advances state with offline decay without mutating input", () => {
  const state = { hunger: 80, energy: 80 };
  const next = agent.advanceState({ state, config, elapsedSeconds: 3600, offline: true });
  assert.equal(next.hunger, 75.5);
  assert.equal(next.energy, 76.85);
  assert.deepEqual(state, { hunger: 80, energy: 80 });
});

test("applies explicit interaction effects and rejects unknown actions", () => {
  const state = { hunger: 30, energy: 70, fun: 40 };
  const fed = agent.applyInteraction({ state, config, action: "feed", nowUnix: 500 });
  assert.equal(fed.applied, true);
  assert.equal(fed.state.hunger, 54);
  assert.equal(fed.state.lastInteractionUnix, 500);
  assert.equal(agent.applyInteraction({ state, config, action: "unknown" }).applied, false);
});

test("accepts a configured interaction when its metric is already at the upper bound", () => {
  const state = { hunger: 100 };
  const result = agent.applyInteraction({ state, config, action: "feed", nowUnix: 900 });
  assert.equal(result.applied, true);
  assert.deepEqual(result.changed, []);
  assert.equal(result.state.hunger, 100);
  assert.equal(result.state.lastInteractionUnix, 900);
});

test("caps elapsed offline time", () => {
  assert.equal(agent.capOfflineTime({ lastSeenUnix: 100, nowUnix: 99999, maxOfflineHours: 8 }), 28800);
});

test("is discovered and registered by the shared CoreAI agent registry", () => {
  assert.equal(AgentRegistry.getAgent("needs-driven-utility"), agent);
  assert.equal(componentLoadReport.agentErrors.length, 0);
});
