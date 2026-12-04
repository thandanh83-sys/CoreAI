import test from "node:test";
import assert from "node:assert/strict";
import { evaluateObjectives } from "../index.js";
import { createDungeonObjectiveResolvers } from "../dungeon_adapter.js";

test("evaluates required and optional declarative objectives", () => {
  const result = evaluateObjectives([
    { id: "meet-guide", description: "Meet the guide", when: { allFlags: ["met-guide"] } },
    { id: "optional-map", required: false, when: { allKnowledge: ["map"] } }
  ], { flags: ["met-guide"], knowledge: [] });

  assert.equal(result.objectives[0].status, "completed");
  assert.equal(result.objectives[1].status, "optional");
  assert.deepEqual(result.summary, {
    total: 2,
    requiredTotal: 1,
    requiredCompleted: 1,
    remainingRequired: 0,
    completionRatio: 1,
    complete: true
  });
});

test("reports unresolved objective types and duplicate IDs", () => {
  const result = evaluateObjectives([
    { id: "unknown", type: "not-registered" },
    { id: "unknown", when: {} }
  ], {});
  assert.equal(result.objectives[0].status, "unresolved");
  assert.equal(result.errors[0].code, "duplicate_objective_id");
  assert.equal(result.summary.complete, false);
});

test("adapts Dungeon campaign objective semantics through explicit resolvers", () => {
  const result = evaluateObjectives([
    { id: "talk", type: "talk", target: "village_elder" },
    { id: "lore", type: "lore", target: "village_letter" },
    { id: "clear", type: "defeat_all" },
    { id: "boss", type: "defeat", target: "lab_guardian" },
    { id: "story", type: "story" }
  ], {
    npcQuestFlags: { village_elder: "met_village_elder" },
    flags: ["met_village_elder", "defeated_lab_guardian"],
    knowledge: ["village_letter"],
    remainingEnemies: 0,
    values: { levelCompleted: true }
  }, { resolvers: createDungeonObjectiveResolvers() });

  assert.equal(result.summary.complete, true);
  assert.equal(result.summary.requiredCompleted, 5);
});

test("does not mutate objective or context input", () => {
  const objectives = [{ id: "ready", when: { allFlags: ["ready"] } }];
  const context = { flags: ["ready"] };
  const beforeObjectives = structuredClone(objectives);
  const beforeContext = structuredClone(context);
  evaluateObjectives(objectives, context);
  assert.deepEqual(objectives, beforeObjectives);
  assert.deepEqual(context, beforeContext);
});

test("invalid objective records are reported instead of crashing the full list", () => {
  const result = evaluateObjectives([null, { id: "valid", when: {} }, { description: "missing id" }], {});
  assert.equal(result.objectives.length, 1);
  assert.equal(result.errors.length, 2);
  assert.equal(result.summary.complete, false);
});
