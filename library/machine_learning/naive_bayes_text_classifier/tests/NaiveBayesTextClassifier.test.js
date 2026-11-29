import test from "node:test";
import assert from "node:assert/strict";
import { NaiveBayesTextClassifier } from "../index.js";

test("learns token distributions and predicts the matching class", () => {
  const model = new NaiveBayesTextClassifier();
  model.fit(
    ["blue ocean calm water", "quiet sea blue", "loud engine road", "fast car engine"],
    ["nature", "nature", "vehicle", "vehicle"]
  );
  assert.equal(model.predict("blue calm sea"), "nature");
  assert.equal(model.predict("engine fast car"), "vehicle");
});

test("returns normalized probabilities in descending order", () => {
  const model = new NaiveBayesTextClassifier({ alpha: 0.5 });
  model.fit(["apple fruit", "pear fruit", "bus road", "train road"], ["food", "food", "travel", "travel"]);
  const result = model.predictProba("apple fruit");
  assert.equal(result[0].label, "food");
  assert.ok(Math.abs(result.reduce((sum, item) => sum + item.probability, 0) - 1) < 1e-12);
  assert.ok(result[0].probability >= result[1].probability);
});

test("handles unseen tokens and an empty string without returning invalid probabilities", () => {
  const model = new NaiveBayesTextClassifier();
  model.fit(["red"], ["a"]).fit(["red", "blue"], ["a", "b"]);
  const result = model.predictProba("unseen words");
  assert.equal(result.length, 2);
  assert.ok(result.every(item => Number.isFinite(item.probability)));
  assert.equal(model.predict(""), "a");
});

test("supports a caller tokenizer and stop-word list", () => {
  const model = new NaiveBayesTextClassifier({
    tokenizer: text => text.split(/\s+/),
    stopWords: ["the"]
  });
  model.fit(["the apple", "the pear", "the bus"], ["food", "food", "travel"]);
  assert.equal(model.predict("the apple"), "food");
  assert.equal(model.stats().vocabularySize, 3);
});

test("rejects invalid training data and prediction before fit", () => {
  const model = new NaiveBayesTextClassifier();
  assert.throws(() => model.predict("hello"), /fit/);
  assert.throws(() => model.fit(["ok"], []), /match/);
  assert.throws(() => new NaiveBayesTextClassifier({ alpha: 0 }), /alpha/);
});
