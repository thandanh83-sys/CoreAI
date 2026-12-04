import test from "node:test";
import assert from "node:assert/strict";
import { validateGameContent } from "../index.js";

const plants = { "hoa-sen": {} };
const zombies = { "cuong-thi": {} };

test("accepts valid Plant content and rejects unsupported abilities", () => {
  const valid = { name: "Hoa Sen", cost: 50, hp: 300, type: "producer", abilities: { growth_stages: [
    { after_seconds: 10, sun_amount: 25, production_rate: 8 }
  ] } };
  assert.deepEqual(validateGameContent("plants", "hoa-sen-moi", valid), []);
  valid.abilities.unknown = true;
  assert.ok(validateGameContent("plants", "hoa-sen-moi", valid).some(error => error.includes("Unsupported Plant ability")));
});

test("checks Zombie summon references and numeric values", () => {
  const value = { name: "Zombie", hp: 100, speed: 10, armor: { hp: 20 }, abilities: { summons: "missing" } };
  const errors = validateGameContent("zombies", "zombie-moi", value, { zombies });
  assert.ok(errors.some(error => error.includes("Unknown summon Zombie ID")));
});

test("checks Level references, wave values and boss requirements", () => {
  const value = { name: "Level", available_plants: ["hoa-sen", "missing"], waves: [
    { zombies: ["cuong-thi"], count: 0, interval: 1 }
  ], special_mechanics: ["boss_wave"], water_lanes: [5] };
  const errors = validateGameContent("levels", "level-1", value, { plants, zombies });
  assert.ok(errors.some(error => error.includes("Unknown Plant ID")));
  assert.ok(errors.some(error => error.includes("count")));
  assert.ok(errors.some(error => error.includes("boss_wave")));
  assert.ok(errors.some(error => error.includes("water_lanes")));
});

test("rejects executable behavior paths and unsupported data kinds", () => {
  assert.ok(validateGameContent("plants", "plant", {
    name: "Plant", cost: 1, hp: 1, type: "wall", behavior_script: "res://unsafe.gd"
  }).some(error => error.includes("manual code review")));
  assert.ok(validateGameContent("characters", "x", { name: "X" }).some(error => error.includes("Unsupported data kind")));
});
