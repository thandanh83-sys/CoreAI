import test from "node:test";
import assert from "node:assert/strict";
import { isFiniteNumber, isRecord } from "./runtime_types.js";

test("isRecord accepts non-null non-array objects", () => {
  assert.equal(isRecord({}), true);
  assert.equal(isRecord(Object.create(null)), true);
  assert.equal(isRecord(new Date()), true);
});

test("isRecord rejects null, arrays and primitives", () => {
  for (const value of [null, undefined, [], "text", 1, true]) {
    assert.equal(isRecord(value), false);
  }
});

test("isFiniteNumber accepts finite numeric values only", () => {
  for (const value of [0, -1, 2.5, Number.MAX_SAFE_INTEGER]) {
    assert.equal(isFiniteNumber(value), true);
  }
  for (const value of [NaN, Infinity, -Infinity, "2", null, undefined]) {
    assert.equal(isFiniteNumber(value), false);
  }
});
