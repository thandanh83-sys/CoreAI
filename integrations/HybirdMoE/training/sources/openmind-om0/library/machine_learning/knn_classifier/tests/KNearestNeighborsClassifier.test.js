import test from "node:test";
import assert from "node:assert/strict";
import { KNearestNeighborsClassifier } from "../index.js";

const features = [[0, 0], [0, 1], [8, 8], [9, 8]];
const labels = ["near-origin", "near-origin", "far", "far"];

test("classifies a new point by its closest samples", () => {
  const model = new KNearestNeighborsClassifier({ nNeighbors: 3 }).fit(features, labels);
  assert.equal(model.predict([0.2, 0.1]), "near-origin");
  assert.equal(model.predict([8.6, 8.2]), "far");
});

test("supports distance weighting and zero-distance neighbors", () => {
  const model = new KNearestNeighborsClassifier({ nNeighbors: 3, weights: "distance" })
    .fit([[0], [0], [2]], ["a", "b", "b"]);
  assert.equal(model.predict([0]), "a");
  assert.equal(model.predictProba([0])[0].probability, 0.5);
});

test("supports Manhattan distance and deterministic ties", () => {
  const model = new KNearestNeighborsClassifier({ nNeighbors: 2, metric: "manhattan" })
    .fit([[0], [2]], ["first", "second"]);
  assert.equal(model.predict([1]), "first");
  assert.equal(model.kneighbors([1])[0].index, 0);
});

test("supports a batch of queries and clamps k to the training count", () => {
  const model = new KNearestNeighborsClassifier({ nNeighbors: 9 }).fit(features, labels);
  assert.deepEqual(model.predict([[0, 0], [9, 9]]), ["near-origin", "near-origin"]); // all four neighbors tie 2–2; first-seen class wins
  assert.equal(model.kneighbors([0, 0]).length, 4);
});

test("rejects inconsistent input and prediction before fitting", () => {
  const model = new KNearestNeighborsClassifier();
  assert.throws(() => model.predict([0, 0]), /fit/);
  assert.throws(() => model.fit([[1], [2, 3]], ["a", "b"]), /rectangular/);
  assert.throws(() => model.fit([[1]], [""]), /labels/);
});
