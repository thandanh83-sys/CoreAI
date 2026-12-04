import test from "node:test";
import assert from "node:assert/strict";
import { GameContentRoleCatalog } from "../index.js";

test("exposes all source role profiles without mutable shared state", () => {
  const roles = GameContentRoleCatalog.list();
  assert.equal(roles.length, 12);
  roles[0].name = "mutated";
  assert.equal(GameContentRoleCatalog.get("master").name, "Master Coordinator");
});

test("returns null for unknown roles", () => {
  assert.equal(GameContentRoleCatalog.get("not-a-role"), null);
});
