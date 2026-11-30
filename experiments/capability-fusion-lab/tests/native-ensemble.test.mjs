import test from "node:test";
import assert from "node:assert/strict";
import { KNearestNeighborsClassifier } from "../../../library/machine_learning/knn_classifier/index.js";
import { DecisionTreeClassifier } from "../../../library/machine_learning/decision_tree_classifier/index.js";
import { ProbabilityAveragingEnsemble } from "../native-ensemble.mjs";

function makeEnsemble() {
  return new ProbabilityAveragingEnsemble({
    estimators: [
      {id: "knn", estimator: new KNearestNeighborsClassifier({nNeighbors: 3, metric: "euclidean", weights: "distance"}), weight: 1},
      {id: "decision-tree", estimator: new DecisionTreeClassifier({maxDepth: 3}), weight: 1}
    ]
  });
}

const features = [[0,0],[0,1],[1,0],[1,1],[0.1,0.1],[0.9,0.9]];
const labels = ["near-origin","mixed","mixed","far-corner","near-origin","far-corner"];

test("combines KNN and Decision Tree as a bounded AI-model ensemble", () => {
  const model = makeEnsemble().fit(features, labels);
  const probabilities = model.predictProba([0.05,0.05]);
  assert.equal(probabilities.length, 3);
  assert.ok(probabilities.every(item => Number.isFinite(item.probability) && item.probability >= 0 && item.probability <= 1));
  assert.ok(Math.abs(probabilities.reduce((sum,item) => sum + item.probability, 0) - 1) < 1e-9);
  assert.equal(model.predict([0.05,0.05]), probabilities[0].label);
  assert.deepEqual(model.stats().estimators.map(item => item.id), ["knn","decision-tree"]);
});

test("does not predict before fitting and rejects malformed feature input", () => {
  const model = makeEnsemble();
  assert.throws(() => model.predict([0,0]), /Call fit/);
  assert.throws(() => model.fit([[0,0],[1]], ["a","b"]), /rectangular matrix/);
  assert.throws(() => model.fit([[0,0],[1,1]], ["a"]), /labels must match/);
});

test("fails closed when a model returns invalid probabilities", () => {
  const bad = {
    fit() { return this; },
    predictProba() { return [{label: "a", probability: 0.7},{label: "b", probability: 0.7}]; }
  };
  const model = new ProbabilityAveragingEnsemble({
    estimators: [
      {id: "good", estimator: new KNearestNeighborsClassifier({nNeighbors: 1})},
      {id: "bad", estimator: bad}
    ]
  });
  model.fit([[0],[1]], ["a","b"]);
  assert.throws(() => model.predictProba([0.2]), /probabilities must sum to 1/);
});

test("bounds estimator count and rejects duplicate IDs or invalid weights", () => {
  assert.throws(() => new ProbabilityAveragingEnsemble({
    estimators: [{id:"x",estimator:new KNearestNeighborsClassifier()},{id:"x",estimator:new DecisionTreeClassifier()}]
  }), /duplicate estimator id/);
  assert.throws(() => new ProbabilityAveragingEnsemble({
    estimators: [{id:"x",estimator:new KNearestNeighborsClassifier(),weight:0},{id:"y",estimator:new DecisionTreeClassifier()}]
  }), /finite positive/);
  assert.throws(() => new ProbabilityAveragingEnsemble({
    estimators: Array.from({length:9},(_,i)=>({id:"m"+i,estimator:new KNearestNeighborsClassifier()}))
  }), /configured bound/);
});
