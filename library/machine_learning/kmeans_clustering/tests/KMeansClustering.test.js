import test from "node:test";
import assert from "node:assert/strict";
import { KMeansClustering } from "../index.js";

const samples = [[0, 0], [0, 1], [1, 0], [10, 10], [10, 11], [11, 10]];

test("separates two compact groups and reports inertia", () => {
  const model = new KMeansClustering({ nClusters: 2, seed: 12 }).fit(samples);
  assert.equal(model.labels[0], model.labels[1]);
  assert.equal(model.labels[0], model.labels[2]);
  assert.equal(model.labels[3], model.labels[4]);
  assert.equal(model.labels[3], model.labels[5]);
  assert.notEqual(model.labels[0], model.labels[3]);
  assert.ok(model.inertia < 5);
});

test("uses a reproducible seed", () => {
  const first = new KMeansClustering({ nClusters: 2, seed: 7 }).fit(samples);
  const second = new KMeansClustering({ nClusters: 2, seed: 7 }).fit(samples);
  assert.deepEqual(first.centroids, second.centroids);
  assert.deepEqual(first.labels, second.labels);
});

test("predicts clusters for new rows after fit", () => {
  const model = new KMeansClustering({ nClusters: 2 }).fit(samples);
  const labels = model.predict([[0.2, 0.1], [10.5, 10.2]]);
  assert.equal(labels[0], model.labels[0]);
  assert.equal(labels[1], model.labels[3]);
});

test("supports a single unique point without producing invalid centroids", () => {
  const model = new KMeansClustering({ nClusters: 2 }).fit([[1, 1], [1, 1], [1, 1]]);
  assert.equal(model.centroids.length, 2);
  assert.ok(model.centroids.flat().every(Number.isFinite));
});

test("rejects impossible cluster counts and invalid features", () => {
  assert.throws(() => new KMeansClustering({ nClusters: 4 }).fit([[1], [2]]), /exceed/);
  assert.throws(() => new KMeansClustering().fit([[1], [NaN]]), /finite/);
});
