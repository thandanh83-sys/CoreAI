import test from "node:test";
import assert from "node:assert/strict";
import { evaluateGate, matchesConditions, selectDialogue } from "../index.js";

test("selects a repeat-visit line when the persistent flag exists", () => {
  const result = selectDialogue([
    { id: "repeat", priority: 2, when: { allFlags: ["met-guide"] }, text: "Welcome back." },
    { id: "first", priority: 1, text: "Hello, traveler." }
  ], { flags: ["met-guide"] });
  assert.equal(result.ruleId, "repeat");
  assert.equal(result.text, "Welcome back.");
});

test("prioritizes the most specific matching dialogue rule", () => {
  const result = selectDialogue([
    { id: "general", priority: 1, text: "Hello." },
    { id: "specific", priority: 5, when: { allKnowledge: ["chapter-one"] }, text: "You found the record." }
  ], { knowledge: ["chapter-one"] });
  assert.equal(result.ruleId, "specific");
});

test("checks combined flags, knowledge and context values", () => {
  assert.equal(matchesConditions({
    allFlags: ["opened-gate"],
    noneFlags: ["boss-active"],
    anyKnowledge: ["lore-a", "lore-b"],
    minimum: { reputation: 3 }
  }, {
    flags: ["opened-gate"],
    knowledge: ["lore-b"],
    values: { reputation: 4 }
  }), true);
});

test("reports missing requirements for a locked gate", () => {
  const result = evaluateGate(
    { allFlags: ["key-found"], allKnowledge: ["map-fragment"], lockedMessage: "Still locked." },
    { flags: [], knowledge: [] }
  );
  assert.equal(result.unlocked, false);
  assert.deepEqual(result.missingFlags, ["key-found"]);
  assert.deepEqual(result.missingKnowledge, ["map-fragment"]);
});
