import test from "node:test";
import assert from "node:assert/strict";
import { LifecycleStateMachine } from "../index.js";

test("allows configured transitions and emits events", () => {
  const machine = new LifecycleStateMachine({
    initialState: "idle",
    transitions: { idle: ["running"], running: ["completed", "failed"] }
  });
  const events = [];
  machine.subscribe(event => events.push(event));
  const result = machine.transition("running", { taskId: "t1" });
  assert.equal(result.changed, true);
  assert.equal(machine.getState(), "running");
  assert.equal(events.length, 1);
  assert.deepEqual(events[0].payload, { taskId: "t1" });
});

test("rejects illegal transitions without changing state", () => {
  const machine = new LifecycleStateMachine({ initialState: "idle", transitions: { idle: ["running"] } });
  assert.equal(machine.transition("completed").rejected, true);
  assert.equal(machine.getState(), "idle");
});

test("supports idempotent transition and unsubscribe", () => {
  const machine = new LifecycleStateMachine({ initialState: "idle", transitions: { idle: ["running"] } });
  let count = 0;
  const unsubscribe = machine.subscribe(() => count++);
  assert.equal(machine.transition("idle").changed, false);
  machine.transition("running");
  unsubscribe();
  assert.equal(count, 1);
});
