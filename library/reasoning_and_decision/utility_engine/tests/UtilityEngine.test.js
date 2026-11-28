import test from "node:test";
import assert from "node:assert/strict";
import {
  rankCandidates,
  chooseAction,
  applyMetricDecay,
  applyMetricEffects,
  capElapsedSeconds
} from "../index.js";

test("ranks needs by weighted distance below threshold", () => {
  const ranked = rankCandidates(
    { hunger: 20, energy: 35 },
    [
      { id: "eat", action: "eat", metric: "hunger", threshold: 48, weight: 1.2 },
      { id: "rest", action: "rest", metric: "energy", threshold: 48, weight: 1.0 }
    ]
  );
  assert.equal(ranked[0].action, "eat");
  assert.ok(ranked[0].score > ranked[1].score);
});

test("supports above-threshold goals and stable tie order", () => {
  const ranked = rankCandidates({ quality: 50, confidence: 80 }, [
    { id: "quality", metric: "quality", action: "review", threshold: 70, weight: 1 },
    { id: "confidence", metric: "confidence", action: "verify", threshold: 60, weight: 1, direction: "above" }
  ]);
  assert.deepEqual(ranked.map(x => x.action), ["review", "verify"]);
});

test("returns fallback when no goal is active", () => {
  assert.equal(chooseAction({ energy: 80 }, [
    { id: "rest", metric: "energy", threshold: 30, action: "rest" }
  ], { fallbackAction: "idle" }).action, "idle");
});

test("decays metrics and applies offline multiplier with bounds", () => {
  const next = applyMetricDecay(
    { focus: 80, energy: 10 },
    { focus: 10, energy: 5 },
    3600,
    { offline: true, offlineMultiplier: 0.5 }
  );
  assert.deepEqual(next, { focus: 75, energy: 7.5 });
});

test("applies bounded effects without changing the source state", () => {
  const original = { energy: 95, fun: 10 };
  const result = applyMetricEffects(original, { energy: 20, fun: -20 });
  assert.deepEqual(result.state, { energy: 100, fun: 0 });
  assert.deepEqual(original, { energy: 95, fun: 10 });
  assert.equal(result.changed.length, 2);
});

test("caps elapsed time and rejects invalid timestamps", () => {
  assert.equal(capElapsedSeconds(100, 100000, 8), 28800);
  assert.equal(capElapsedSeconds(100, 90, 8), 0);
});
