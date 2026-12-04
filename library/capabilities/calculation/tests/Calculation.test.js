import test from "node:test";
import assert from "node:assert/strict";
import {calculateExpression} from "../index.js";

test("calculates arithmetic with precedence and parentheses", () => {
  assert.equal(calculateExpression("2 + 3 * (4 - 1)").value, 11);
  assert.equal(calculateExpression("(2 + 3) * 4").value, 20);
});

test("supports right-associative powers and unary signs", () => {
  assert.equal(calculateExpression("2^3^2").value, 512);
  assert.equal(calculateExpression("-2^2").value, -4);
});

test("supports constants and bounded math functions", () => {
  assert.ok(Math.abs(calculateExpression("sin(pi / 2)").value - 1) < 1e-12);
  assert.equal(calculateExpression("sqrt(81) + max(2, 5, 3)").value, 14);
});

test("rejects invalid expressions, unknown functions and divide-by-zero", () => {
  assert.throws(() => calculateExpression("1 / 0"), /Division by zero/);
  assert.throws(() => calculateExpression("process.exit()"), /Unknown function or constant/);
  assert.throws(() => calculateExpression("1 +"), /Unexpected end/);
  assert.throws(() => calculateExpression("2 ** 3"), /Unsupported token/);
});

test("enforces input and token limits", () => {
  assert.throws(() => calculateExpression(" "), /1 to 512 characters/);
  assert.throws(() => calculateExpression("1".repeat(513)), /1 to 512 characters/);
});
