import test from "node:test";
import assert from "node:assert/strict";
import { VectorSimilarityIndex } from "../index.js";

test("ranks vectors by cosine similarity", () => {
  const index = new VectorSimilarityIndex({ dimension: 2 });
  index.addMany([
    { id: "aligned", vector: [1, 0], metadata: { group: "a" } },
    { id: "diagonal", vector: [1, 1], metadata: { group: "b" } },
    { id: "opposite", vector: [-1, 0], metadata: { group: "b" } }
  ]);
  assert.equal(index.search([1, 0])[0].id, "aligned");
  assert.equal(index.search([1, 0])[2].id, "opposite");
});

test("supports metadata filters and defensive metadata copies", () => {
  const index = new VectorSimilarityIndex({ metric: "dot" });
  index.upsert({ id: "one", vector: [1, 0], metadata: { type: "article" } });
  index.upsert({ id: "two", vector: [0, 2], metadata: { type: "image" } });
  const result = index.search([0, 1], { filter: metadata => metadata.type === "image" });
  assert.equal(result.length, 1);
  assert.equal(result[0].id, "two");
  result[0].metadata.type = "changed";
  assert.equal(index.search([0, 1])[0].metadata.type, "image");
});

test("supports upsert, remove and clear", () => {
  const index = new VectorSimilarityIndex();
  index.upsert({ id: 1, vector: [1, 2] });
  index.upsert({ id: 1, vector: [2, 3] });
  assert.equal(index.stats().records, 1);
  assert.equal(index.remove(1), true);
  index.upsert({ id: "x", vector: [0, 1] }).clear();
  assert.equal(index.stats().records, 0);
});

test("supports Euclidean distance and deterministic ties", () => {
  const index = new VectorSimilarityIndex({ metric: "euclidean", dimension: 2 });
  index.addMany([
    { id: "b", vector: [1, 0] },
    { id: "a", vector: [-1, 0] }
  ]);
  assert.equal(index.search([0, 0])[0].id, "a");
  assert.equal(index.search([0, 0])[0].distance, 1);
});

test("rejects inconsistent dimensions and invalid queries", () => {
  const index = new VectorSimilarityIndex({ dimension: 2 });
  assert.throws(() => index.upsert({ id: "x", vector: [1] }), /dimension/);
  assert.throws(() => index.search([1, 2, 3]), /dimension/);
  assert.throws(() => index.upsert({ id: "bad", vector: [NaN, 0] }), /finite/);
});
