import test from "node:test";
import assert from "node:assert/strict";
import { DiagnosticRunner } from "../index.js";

test("registers checks and exposes metadata without callback references", () => {
  const runner = new DiagnosticRunner();
  const unregister = runner.register({ id: "filesystem.ready", run: () => true, critical: true, tags: ["local"] });
  assert.deepEqual(runner.list(), [{ id: "filesystem.ready", critical: true, tags: ["local"] }]);
  assert.equal(unregister(), true);
  assert.deepEqual(runner.list(), []);
});

test("rejects invalid and duplicate check registrations", () => {
  const runner = new DiagnosticRunner();
  assert.throws(() => runner.register({ id: "Bad ID", run: () => true }), /stable lowercase/);
  assert.throws(() => runner.register({ id: "valid", run: true }), /must be a function/);
  runner.register({ id: "valid", run: () => true });
  assert.throws(() => runner.register({ id: "valid", run: () => true }), /duplicate/);
});

test("runs checks sequentially and returns structured pass/fail results", async () => {
  const runner = new DiagnosticRunner({ clock: (() => { let time = 10; return () => time++; })() });
  const order = [];
  runner.register({ id: "first", run: async ({ context }) => { order.push(1); return { ok: context.ready }; } });
  runner.register({ id: "second", run: () => { order.push(2); return false; } });
  const report = await runner.run({ context: { ready: true } });
  assert.deepEqual(order, [1, 2]);
  assert.equal(report.status, "failed");
  assert.deepEqual(report.summary, { total: 2, passed: 1, failed: 1, skipped: 0, criticalFailures: 0 });
});

test("captures thrown errors without stopping non-critical checks", async () => {
  const runner = new DiagnosticRunner();
  runner.register({ id: "throws", run: () => { throw new Error("broken"); } });
  runner.register({ id: "continues", run: () => ({ ok: true }) });
  const report = await runner.run();
  assert.equal(report.checks[0].error, "broken");
  assert.equal(report.checks[1].status, "passed");
});

test("supports critical short-circuiting and records skipped checks", async () => {
  const runner = new DiagnosticRunner();
  runner.register({ id: "critical", critical: true, run: () => false });
  runner.register({ id: "later", run: () => true });
  const report = await runner.run({ stopOnCriticalFailure: true });
  assert.equal(report.status, "failed");
  assert.equal(report.checks[1].reason, "critical-check-failed");
  assert.equal(report.summary.criticalFailures, 1);
});

test("honors an already-aborted signal and reports an incomplete run", async () => {
  const runner = new DiagnosticRunner();
  runner.register({ id: "not-run", run: () => true });
  const report = await runner.run({ signal: { aborted: true } });
  assert.equal(report.status, "incomplete");
  assert.equal(report.summary.skipped, 1);
});

test("validates run options and accepts an empty suite", async () => {
  const runner = new DiagnosticRunner();
  await assert.rejects(() => runner.run({ context: [] }), /context must be an object/);
  await assert.rejects(() => runner.run({ signal: {} }), /signal must expose/);
  const report = await runner.run();
  assert.equal(report.status, "passed");
  assert.equal(report.summary.total, 0);
});
test("passes the signal to active checks and skips later checks after cancellation", async () => {
  const runner = new DiagnosticRunner();
  const signal = { aborted: false };
  let observedSignal = null;
  runner.register({ id: "first", run: ({ signal: received }) => { observedSignal = received; signal.aborted = true; return true; } });
  runner.register({ id: "second", run: () => true });
  const report = await runner.run({ signal });
  assert.equal(observedSignal, signal);
  assert.equal(report.checks[0].status, "passed");
  assert.equal(report.checks[1].status, "skipped");
  assert.equal(report.checks[1].reason, "aborted");
});
