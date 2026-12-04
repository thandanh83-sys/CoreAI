import test from "node:test";
import assert from "node:assert/strict";
import { WorkflowGraphEngine } from "../index.js";

test("runs a dependency graph in topological order and exposes dependency outputs", async () => {
  const order = [];
  const engine = new WorkflowGraphEngine({ nodes: [
    { id: "load", run: async () => { order.push("load"); return 4; } },
    { id: "double", dependsOn: ["load"], run: async ({ dependencies }) => {
      order.push("double");
      return dependencies.load.output * 2;
    } },
    { id: "format", dependsOn: ["double"], run: async ({ dependencies }) => {
      order.push("format");
      return `value=${dependencies.double.output}`;
    } }
  ] });
  const report = await engine.run(null);
  assert.deepEqual(order, ["load", "double", "format"]);
  assert.equal(report.status, "completed");
  assert.equal(report.results.format, "value=8");
});

test("runs independent nodes concurrently within the configured limit", async () => {
  let active = 0;
  let peak = 0;
  const run = async () => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise(resolve => setTimeout(resolve, 8));
    active -= 1;
  };
  const engine = new WorkflowGraphEngine({
    maxConcurrency: 2,
    nodes: ["a", "b", "c", "d"].map(id => ({ id, run }))
  });
  const report = await engine.run({});
  assert.equal(report.completedNodes, 4);
  assert.equal(peak, 2);
});

test("skips a node when its condition is false and skips its dependents", async () => {
  const engine = new WorkflowGraphEngine({ nodes: [
    { id: "gate", run: async () => 1 },
    { id: "branch", dependsOn: ["gate"], when: () => false, run: async () => 2 },
    { id: "after", dependsOn: ["branch"], run: async () => 3 }
  ] });
  const report = await engine.run({});
  assert.equal(report.nodes.find(node => node.id === "branch").skipReason, "condition-not-met");
  assert.equal(report.nodes.find(node => node.id === "after").skipReason, "dependency-not-run");
  assert.equal(report.status, "completed");
});

test("stops scheduling new nodes after a failure by default", async () => {
  const calls = [];
  const engine = new WorkflowGraphEngine({ maxConcurrency: 1, nodes: [
    { id: "bad", run: async () => { calls.push("bad"); throw new Error("broken"); } },
    { id: "later", run: async () => { calls.push("later"); return true; } }
  ] });
  const report = await engine.run({});
  assert.equal(report.status, "failed");
  assert.deepEqual(calls, ["bad"]);
  assert.equal(report.nodes[1].status, "skipped");
});

test("continues independent branches when stopOnError is false", async () => {
  const engine = new WorkflowGraphEngine({ nodes: [
    { id: "bad", run: async () => { throw new Error("broken"); } },
    { id: "good", run: async () => "ok" },
    { id: "blocked", dependsOn: ["bad"], run: async () => "not-run" }
  ] });
  const report = await engine.run({}, { stopOnError: false });
  assert.equal(report.status, "failed");
  assert.equal(report.results.good, "ok");
  assert.equal(report.nodes.find(node => node.id === "blocked").status, "skipped");
});

test("retries a failing node and records the successful attempt count", async () => {
  let attempts = 0;
  const engine = new WorkflowGraphEngine({ nodes: [
    { id: "retry", retries: 2, run: async () => {
      attempts += 1;
      if (attempts < 3) throw new Error("temporary");
      return "recovered";
    } }
  ] });
  const report = await engine.run({});
  assert.equal(report.status, "completed");
  assert.equal(report.nodes[0].attempts, 3);
  assert.equal(report.results.retry, "recovered");
});

test("reports a timeout as a node failure", async () => {
  const engine = new WorkflowGraphEngine({ nodes: [
    { id: "slow", timeoutMs: 5, run: () => new Promise(resolve => setTimeout(() => resolve("late"), 30)) }
  ] });
  const report = await engine.run({});
  assert.equal(report.status, "failed");
  assert.match(report.nodes[0].error, /timeout/i);
});

test("cancels an active node through an AbortSignal", async () => {
  const controller = new AbortController();
  const engine = new WorkflowGraphEngine({ maxConcurrency: 1, nodes: [
    { id: "wait", run: ({ signal }) => new Promise((resolve, reject) => {
      signal.addEventListener("abort", () => {
        const error = new Error("cancelled");
        error.name = "AbortError";
        reject(error);
      }, { once: true });
    }) },
    { id: "later", run: async () => "not-run" }
  ] });
  const pending = engine.run({}, { signal: controller.signal });
  setTimeout(() => controller.abort("test cancellation"), 5);
  const report = await pending;
  assert.equal(report.status, "cancelled");
  assert.equal(report.nodes.find(node => node.id === "wait").status, "cancelled");
  assert.equal(report.nodes.find(node => node.id === "later").status, "cancelled");
});

test("rejects duplicate IDs, unknown dependencies and cycles", () => {
  assert.throws(() => new WorkflowGraphEngine({ nodes: [
    { id: "x", run() {} }, { id: "x", run() {} }
  ] }), /Duplicate/);
  assert.throws(() => new WorkflowGraphEngine({ nodes: [
    { id: "x", dependsOn: ["missing"], run() {} }
  ] }), /unknown node/);
  assert.throws(() => new WorkflowGraphEngine({ nodes: [
    { id: "x", dependsOn: ["y"], run() {} },
    { id: "y", dependsOn: ["x"], run() {} }
  ] }), /cycle/i);
});

test("supports a failed dependency only when explicitly configured", async () => {
  const engine = new WorkflowGraphEngine({ nodes: [
    { id: "source", run: async () => { throw new Error("no data"); } },
    { id: "fallback", dependsOn: ["source"], runOnFailedDependencies: true,
      run: async ({ dependencies }) => dependencies.source.status }
  ] });
  const report = await engine.run({}, { stopOnError: false });
  assert.equal(report.results.fallback, "failed");
});
