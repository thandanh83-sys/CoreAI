import test from "node:test";
import assert from "node:assert/strict";
import { CollaborativeFilteringRecommender } from "../index.js";

const ratings = [
  { userId: "u1", itemId: "book-a", rating: 5 },
  { userId: "u1", itemId: "book-b", rating: 4 },
  { userId: "u2", itemId: "book-a", rating: 5 },
  { userId: "u2", itemId: "book-b", rating: 4 },
  { userId: "u2", itemId: "book-c", rating: 5 },
  { userId: "u3", itemId: "book-a", rating: 1 },
  { userId: "u3", itemId: "book-b", rating: 2 },
  { userId: "u3", itemId: "book-c", rating: 1 }
];

test("recommends items preferred by similar users", () => {
  const model = new CollaborativeFilteringRecommender().fit(ratings);
  const result = model.recommend("u1");
  assert.equal(result[0].itemId, "book-c");
  assert.ok(result[0].predictedRating > 4);
});

test("returns an existing rating when the item is already known", () => {
  const model = new CollaborativeFilteringRecommender().fit(ratings);
  assert.equal(model.predictRating("u1", "book-a"), 5);
});

test("uses a global fallback for unknown users and a user mean when no neighbors exist", () => {
  const model = new CollaborativeFilteringRecommender().fit([
    { userId: "u1", itemId: "a", rating: 2 },
    { userId: "u1", itemId: "b", rating: 4 },
    { userId: "u2", itemId: "c", rating: 5 }
  ]);
  assert.equal(model.predictRating("unknown", "a"), model.globalMean);
  assert.equal(model.predictRating("u1", "c"), 3);
  assert.deepEqual(model.recommend("unknown"), []);
});

test("clamps predictions to the observed rating range", () => {
  const model = new CollaborativeFilteringRecommender().fit(ratings);
  const prediction = model.predictRating("u1", "book-c");
  assert.ok(prediction >= model.minRating && prediction <= model.maxRating);
});

test("rejects duplicate pairs and malformed identifiers", () => {
  assert.throws(() => new CollaborativeFilteringRecommender().fit([
    { userId: "u", itemId: "i", rating: 1 },
    { userId: "u", itemId: "i", rating: 2 }
  ]), /duplicate/);
  assert.throws(() => new CollaborativeFilteringRecommender().fit([{ userId: "", itemId: "i", rating: 1 }]), /userId/);
});
