import test from "node:test";
import assert from "node:assert/strict";
import { QLearningAgent } from "../index.js";

test("updates Q-values with the temporal-difference target", () => {
  const agent = new QLearningAgent({
    actions: ["left", "right"],
    learningRate: 0.5,
    discountFactor: 0.9,
    epsilon: 0,
    seed: 1
  });
  agent.update({ state: "s1", action: "right", reward: 2, nextState: "s2" });
  agent.update({ state: "s2", action: "left", reward: 4, nextState: "terminal", terminated: true });
  const second = agent.update({ state: "s1", action: "right", reward: 2, nextState: "s2" });
  assert.equal(second.target, 2 + 0.9 * 4);
  assert.equal(agent.qValues("s1").right, 3.3);
});

test("does not bootstrap from a true terminal state", () => {
  const agent = new QLearningAgent({ actions: ["stay"], learningRate: 1, epsilon: 0 });
  agent.update({ state: "s", action: "stay", reward: 3, nextState: "end", terminated: true });
  assert.equal(agent.qValues("s").stay, 3);
});

test("uses deterministic tie-breaking and decays epsilon by episode", () => {
  const agent = new QLearningAgent({
    actions: ["first", "second"],
    epsilon: 0,
    epsilonMin: 0,
    epsilonDecay: 0.5
  });
  assert.equal(agent.chooseAction("unknown", { explore: false }), "first");
  assert.equal(agent.endEpisode(), 0);
});

test("exports and restores learned values", () => {
  const agent = new QLearningAgent({ actions: ["a", "b"], epsilon: 0.2 });
  agent.update({ state: "room", action: "b", reward: 5, nextState: "goal", terminated: true });
  const restored = new QLearningAgent({ actions: ["a", "b"], epsilon: 0.2 });
  restored.importState(agent.exportState());
  assert.deepEqual(restored.qValues("room"), agent.qValues("room"));
  assert.equal(restored.stats().updates, 1);
});

test("rejects invalid states, actions and rewards", () => {
  const agent = new QLearningAgent({ actions: ["a"] });
  assert.throws(() => agent.chooseAction({ nested: true }), /state/);
  assert.throws(() => agent.update({ state: "s", action: "bad", reward: 1, nextState: "n" }), /action/);
  assert.throws(() => agent.update({ state: "s", action: "a", reward: NaN, nextState: "n" }), /reward/);
});
