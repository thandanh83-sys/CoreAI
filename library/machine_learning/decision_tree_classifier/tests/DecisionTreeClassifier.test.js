import test from "node:test";
import assert from "node:assert/strict";
import { DecisionTreeClassifier } from "../index.js";

test("learns a simple separable numeric rule", () => {
  const model = new DecisionTreeClassifier({ maxDepth: 3 }).fit(
    [[0, 0], [0, 1], [1, 0], [8, 8], [9, 8], [8, 9]],
    ["low", "low", "low", "high", "high", "high"]
  );
  assert.equal(model.predict([0.5, 0.5]), "low");
  assert.equal(model.predict([8.5, 8.2]), "high");
});

test("returns class probabilities that sum to one", () => {
  const model = new DecisionTreeClassifier().fit([[0], [1], [2], [8]], ["a", "a", "b", "b"]);
  const result = model.predictProba([1.5]);
  assert.ok(Math.abs(result.reduce((sum, item) => sum + item.probability, 0) - 1) < 1e-12);
});

test("respects maxDepth and gives deterministic tree exports", () => {
  const data = [[0], [1], [2], [3], [4], [5]];
  const labels = ["a", "a", "b", "b", "c", "c"];
  const first = new DecisionTreeClassifier({ maxDepth: 1 }).fit(data, labels);
  const second = new DecisionTreeClassifier({ maxDepth: 1 }).fit(data, labels);
  assert.deepEqual(first.exportTree(), second.exportTree());
  assert.equal(first.exportTree().type, "split");
});

test("supports batch predictions", () => {
  const model = new DecisionTreeClassifier().fit([[0], [1], [8], [9]], ["a", "a", "b", "b"]);
  assert.deepEqual(model.predict([[0.1], [8.9]]), ["a", "b"]);
});

test("rejects malformed samples and invalid options", () => {
  assert.throws(() => new DecisionTreeClassifier({ maxDepth: -1 }), /maxDepth/);
  const model = new DecisionTreeClassifier();
  assert.throws(() => model.predict([1]), /fit/);
  assert.throws(() => model.fit([[1], [2, 3]], ["a", "b"]), /rectangular/);
});
