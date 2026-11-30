import test from "node:test";
import assert from "node:assert/strict";
import { assessState } from "../index.js";

const petConfig = {
  metrics: ["hunger", "energy", "hygiene", "fun", "affection"],
  bands: [
    { minScore: 0, label: "needs_care" },
    { minScore: 24, label: "unhappy" },
    { minScore: 42, label: "okay" },
    { minScore: 65, label: "content" },
    { minScore: 82, label: "delighted" }
  ]
};

test("reproduces the source pet mood thresholds using local metrics", () => {
  const result = assessState({
    hunger: 90, energy: 90, hygiene: 90, fun: 90, affection: 90
  }, petConfig);
  assert.equal(result.score, 90);
  assert.equal(result.label, "delighted");
  assert.equal(result.band.minScore, 82);
});

test("uses weighted normalized metrics and supports lower-is-better values", () => {
  const result = assessState(
    { health: 80, errors: 2 },
    {
      metrics: [
        { key: "health", min: 0, max: 100, weight: 3 },
        { key: "errors", min: 0, max: 10, weight: 1, direction: "lower" }
      ],
      bands: [{ minScore: 0, label: "low" }, { minScore: 75, label: "high" }]
    }
  );
  assert.equal(result.score, 80);
  assert.equal(result.label, "high");
});

test("clamps out-of-range values and does not mutate input state", () => {
  const state = { need: 120 };
  const result = assessState(state, {
    metrics: ["need"],
    bands: [{ minScore: 0, label: "low" }, { minScore: 90, label: "high" }]
  });
  assert.equal(result.score, 100);
  assert.equal(result.label, "high");
  assert.deepEqual(state, { need: 120 });
});

test("rejects missing metrics, invalid ranges and duplicate bands", () => {
  assert.throws(() => assessState({}, { metrics: ["missing"], bands: [{ minScore: 0, label: "x" }] }), /finite number/);
  assert.throws(() => assessState({ x: 1 }, { metrics: [{ key: "x", min: 2, max: 2 }], bands: [{ minScore: 0, label: "x" }] }), /min < max/);
  assert.throws(() => assessState({ x: 1 }, { metrics: ["x"], bands: [{ minScore: 0, label: "a" }, { minScore: 0, label: "b" }] }), /unique/);
});

test("needs-driven agent exposes the assessment as a reusable capability", async () => {
  const { NeedsDrivenUtilityAgent } = await import("../../../agent_systems/needs_driven_utility_agent/index.js");
  const result = NeedsDrivenUtilityAgent.assessState({
    state: { hunger: 90, energy: 90, hygiene: 90, fun: 90, affection: 90 },
    config: { stateAssessment: petConfig }
  });
  assert.equal(result.label, "delighted");
});

test("local runtime exposes assessment when the agent and config support it", async () => {
  const { NeedsDrivenUtilityAgent } = await import("../../../agent_systems/needs_driven_utility_agent/index.js");
  const { LocalAgentRuntime } = await import("../../../core_systems/local_agent_runtime/index.js");
  const store = {
    async load() { return { source: "defaults" }; },
    async save() { return { saved: true }; }
  };
  const runtime = new LocalAgentRuntime({
    agent: NeedsDrivenUtilityAgent,
    config: { stateAssessment: petConfig },
    store,
    initialState: { hunger: 90, energy: 90, hygiene: 90, fun: 90, affection: 90 },
    clock: () => 100
  });
  await runtime.initialize({ nowUnix: 100 });
  assert.equal(runtime.snapshot().assessment.label, "delighted");
});
