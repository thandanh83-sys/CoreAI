import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
  assert.equal(report.experiment_count, 53);
  assert.equal(report.experiments.some((item) => item.status === "BLOCKED_MISSING_COMPONENT"), false);
  assert.ok(report.experiments.some((item) => item.status === "BLOCKED_DISABLED_COMPONENT"));
  assert.ok(report.experiments.some((item) => item.status === "REFERENCE_OR_ADAPTER_GATED"));
});

test("future adapters are gated even when native components are enabled",()=>{
 const report=analyzeMatrix({components:base,matrix:{experiments:[{id:"adapter-gated",components:["router","memory"],future_adapters:["approved-transport"]}]}});
 assert.equal(report.experiments[0].status,"REFERENCE_OR_ADAPTER_GATED");
 assert.deepEqual(report.experiments[0].gating_reasons,["future_adapters_not_implemented"]);
});
test("collision metrics and promotion gate are exposed without execution",()=>{
 const report=analyzeMatrix({components:base,matrix:{experiments:[{id:"collision",components:["router","memory"],collision_points:["scope conflict"],metrics:["leak_rate"],promotion_gate:"review"}]}});
 assert.equal(report.mode,"PLAN_ONLY_NOT_EXECUTED");
 assert.deepEqual(report.experiments[0].collision_points,["scope conflict"]);
 assert.deepEqual(report.experiments[0].metrics,["leak_rate"]);
 assert.equal(report.experiments[0].promotion_gate,"review");
});
test("malformed component identifiers are rejected",()=>{
 assert.throws(()=>analyzeMatrix({components:base,matrix:{experiments:[{id:"bad",components:["router"," "]}]}}),/invalid component reference/);
});
test("all wave-two experiments include hypothesis, collision points, metrics and promotion gate",async()=>{
 const report=await loadAndAnalyze();
 const ids=new Set(["retrieval-memory-evidence","entity-graph-dedup","model-prompt-output-guard","provider-routing-budget-governance","agent-memory-handoff","agent-critic-consensus","tool-execution-approval-audit","platform-request-session-state","multiplatform-event-client-bridge","proxy-egress-zero-trust","proxy-model-rate-observability","proxy-profile-policy-audit","voice-conversation-loop","multimodal-document-knowledge","codebase-retrieval-patch-review","local-ml-intent-routing","simulation-learning-memory","self-improvement-regression-loop","diagnostics-resource-budget-scheduler","robotics-perception-simulation","cross-domain-research-study-tutor","content-knowledge-factcheck"]);
 const wave=report.experiments.filter(x=>ids.has(x.id));
 assert.equal(wave.length,ids.size);
 for(const item of wave){
  assert.ok(item.hypothesis,item.id);
  assert.ok(item.collision_points.length,item.id);
  assert.ok(item.metrics.length,item.id);
  assert.ok(item.promotion_gate,item.id);
  assert.notEqual(item.status,"BLOCKED_MISSING_COMPONENT",item.id);
 }
});
test("all source-only references resolve to the pinned AI source manifest",async()=>{
 const manifest=JSON.parse(await readFile(new URL("../../../sources/ai-ecosystem/SOURCE_IMPORT.json",import.meta.url),"utf8"));
 const known=new Set(manifest.repositories.map(x=>x.id));
 const matrix=JSON.parse(await readFile(new URL("../matrix.json",import.meta.url),"utf8"));
 for(const experiment of matrix.experiments) for(const id of experiment.source_modules||[]) assert.ok(known.has(id),experiment.id+" unknown source "+id);
});
