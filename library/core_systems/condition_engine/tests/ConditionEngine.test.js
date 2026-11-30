import test from "node:test";
import assert from "node:assert/strict";
import { evaluateConditions, evaluateGate, matchesConditions } from "../index.js";

test("evaluates combined flags, knowledge and numeric values", () => {
  const result = evaluateConditions({
    allFlags: ["met-guide"],
    noneFlags: ["blocked"],
    anyKnowledge: ["map-a", "map-b"],
    minimum: { trust: 2 },
    maximum: { debt: 5 },
    equals: { region: "north" }
  }, {
    flags: ["met-guide"],
    knowledge: ["map-b"],
    values: { trust: 3, debt: 1, region: "north" }
  });
  assert.equal(result.matched, true);
  assert.deepEqual(result.failures, []);
});

test("returns structured failures for missing requirements", () => {
  const result = evaluateConditions({
    allFlags: ["key-found"],
    allKnowledge: ["map-fragment"],
    minimum: { trust: 4 }
  }, { flags: [], knowledge: [], values: { trust: 1 } });
  assert.equal(result.matched, false);
  assert.equal(result.failures.length, 3);
});

test("supports any and none conditions", () => {
  assert.equal(matchesConditions({ anyFlags: ["a", "b"], noneFlags: ["c"] }, { flags: ["b"] }), true);
  assert.equal(matchesConditions({ anyFlags: ["a", "b"] }, { flags: ["c"] }), false);
  assert.equal(matchesConditions({ noneFlags: ["blocked"] }, { flags: ["blocked"] }), false);
});

test("rejects malformed condition objects without throwing", () => {
  assert.equal(evaluateConditions(null, {}).matched, false);
  assert.equal(evaluateConditions({ allFlags: "not-an-array" }, {}).matched, false);
  assert.equal(evaluateConditions({ minimum: [] }, {}).matched, false);
});

test("evaluates gates and reports missing prerequisites", () => {
  const result = evaluateGate(
    { allFlags: ["key"], allKnowledge: ["map"], lockedMessage: "Still locked." },
    { flags: [], knowledge: [] }
  );
  assert.equal(result.unlocked, false);
  assert.deepEqual(result.missingFlags, ["key"]);
  assert.deepEqual(result.missingKnowledge, ["map"]);
  assert.equal(result.reason, "Still locked.");
});
