import test from "node:test";
import assert from "node:assert/strict";
import { SequenceScheduler } from "../index.js";

test("runs steps in order and reports progress", async () => {
  const scheduler = new SequenceScheduler();
  const order = [];
  const report = await scheduler.run([
    async () => { order.push(1); return "a"; },
    async () => { order.push(2); return "b"; }
  ], { onStep: ({ completedSteps }) => assert.ok(completedSteps > 0) });
  assert.deepEqual(order, [1, 2]);
  assert.deepEqual(report, { status: "completed", completedSteps: 2, results: ["a", "b"] });
});

test("cancels a waiting sequence without running later steps", async () => {
  const scheduler = new SequenceScheduler();
  const controller = new AbortController();
  const pending = scheduler.run([
    async () => "first",
    async () => "second"
  ], { signal: controller.signal, delayBetweenMs: 100 });
  setTimeout(() => controller.abort(), 5);
  const report = await pending;
  assert.equal(report.status, "cancelled");
  assert.equal(report.completedSteps, 1);
});

test("rejects concurrent runs and rethrows step errors", async () => {
  const scheduler = new SequenceScheduler();
  let release;
  const pending = scheduler.run([() => new Promise(resolve => { release = resolve; })]);
  await new Promise(resolve => setTimeout(resolve, 0));
  await assert.rejects(scheduler.run([]), /already running/);
  release("done");
  await pending;
  await assert.rejects(scheduler.run([() => { throw new Error("step failed"); }]), /step failed/);
});
