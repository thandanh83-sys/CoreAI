import test from "node:test";
import assert from "node:assert/strict";
import { analyzeMatrix, loadAndAnalyze } from "../analyze.mjs";

const base = [
  { id: "router", enabled: true, category: "routing" },
  { id: "memory", enabled: true, category: "memory" },
  { id: "disabled-adapter", enabled: false, category: "adapter" }
];

test("reports cross-layer combinations without executing them", () => {
  const report = analyzeMatrix({
    components: base,
    matrix: { experiments: [{ id: "a", name: "route+memory", components: ["router", "memory"] }] }
  });
  assert.equal(report.mode, "PLAN_ONLY_NOT_EXECUTED");
  assert.equal(report.ready_for_review, 1);
  assert.equal(report.experiments[0].composition_kind, "cross_layer");
});

test("blocks unknown component references", () => {
  const report = analyzeMatrix({
    components: base,
    matrix: { experiments: [{ id: "a", components: ["router", "missing"] }] }
  });
  assert.equal(report.blocked, 1);
  assert.deepEqual(report.experiments[0].missing_component_ids, ["missing"]);
});

test("blocks disabled adapters", () => {
  const report = analyzeMatrix({
    components: base,
    matrix: { experiments: [{ id: "a", components: ["router", "disabled-adapter"] }] }
  });
  assert.equal(report.experiments[0].status, "BLOCKED_DISABLED_COMPONENT");
});

test("keeps source-research and adapter-gated combinations non-runtime", () => {
  const report = analyzeMatrix({
    components: base,
    matrix: { experiments: [{ id: "a", kind: "source_research_to_native", components: ["router"], source_modules: ["sample-source"] }] }
  });
  assert.equal(report.experiments[0].status, "REFERENCE_OR_ADAPTER_GATED");
  assert.deepEqual(report.experiments[0].source_modules, ["sample-source"]);
});

test("rejects duplicate experiment IDs", () => {
  assert.throws(() => analyzeMatrix({
    components: base,
    matrix: { experiments: [{ id: "a", components: ["router"] }, { id: "a", components: ["memory"] }] }
  }), /duplicate experiment id/);
});

test("rejects duplicate component references", () => {
  assert.throws(() => analyzeMatrix({
    components: base,
    matrix: { experiments: [{ id: "a", components: ["router", "router"] }] }
  }), /duplicate component reference/);
});

test("rejects duplicate component IDs in catalog", () => {
  assert.throws(() => analyzeMatrix({
    components: [...base, { id: "router", enabled: true, category: "other" }],
    matrix: { experiments: [{ id: "a", components: ["router"] }] }
  }), /duplicate component id/);
});

test("requires a non-empty component list", () => {
  assert.throws(() => analyzeMatrix({
    components: base,
    matrix: { experiments: [{ id: "a", components: [] }] }
  }), /needs component references/);
});

test("loads the real OpenMind component catalog and fusion matrix", async () => {
  const report = await loadAndAnalyze();
  assert.equal(report.experiment_count, 24);
  assert.equal(report.experiments.some((item) => item.status === "BLOCKED_MISSING_COMPONENT"), false);
  assert.ok(report.experiments.some((item) => item.status === "BLOCKED_DISABLED_COMPONENT"));
  assert.ok(report.experiments.some((item) => item.status === "REFERENCE_OR_ADAPTER_GATED"));
});
