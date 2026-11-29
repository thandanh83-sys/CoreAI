import test from "node:test";
import assert from "node:assert/strict";
import { GameContentQAAgent } from "../index.js";

test("exposes the manifest-compatible agent contract", () => {
  assert.equal(GameContentQAAgent.agentInfo.key, "game-content-qa");
  for (const method of Object.values(GameContentQAAgent.agentInfo.capabilities)) {
    assert.equal(typeof GameContentQAAgent[method], "function");
  }
});

test("validates content using supplied reference collections", () => {
  const result = GameContentQAAgent.validateLevelContent({
    id: "level-1",
    value: {
      name: "Level 1",
      available_plants: ["plant-a"],
      waves: [{ zombies: ["zombie-a"], count: 1, interval: 2 }]
    },
    collections: { plants: { "plant-a": {} }, zombies: { "zombie-a": {} } }
  });
  assert.deepEqual(result, { valid: true, kind: "levels", id: "level-1", errors: [] });
});

test("reports missing references and returns supported contracts", () => {
  const result = GameContentQAAgent.validatePlantContent({
    id: "plant-a",
    value: { name: "Plant", cost: 10, hp: 10, type: "not-supported" }
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.includes("Unsupported Plant type"));
  assert.ok(GameContentQAAgent.listContracts().plantTypes.includes("shooter"));
});
