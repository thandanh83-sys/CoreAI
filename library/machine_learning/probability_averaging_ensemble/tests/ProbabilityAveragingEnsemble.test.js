import test from "node:test";
import assert from "node:assert/strict";
import { KNearestNeighborsClassifier } from "../../knn_classifier/index.js";
import { DecisionTreeClassifier } from "../../decision_tree_classifier/index.js";
import {
  ProbabilityAveragingEnsemble,
  createNativeKnnDecisionTreeEnsemble
} from "../index.js";

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000;
  };
}

function makeTwoMoonsDataset({seed = 19, noise = 0.25, samplesPerClass = 150} = {}) {
  const random = mulberry32(seed);
  const rows = [];

  for (let label = 0; label < 2; label += 1) {
    for (let index = 0; index < samplesPerClass; index += 1) {
      const theta = random() * Math.PI;
      const u1 = Math.max(random(), 1e-12);
      const v1 = random();
      const z0 = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * v1);
      const u2 = Math.max(random(), 1e-12);
      const v2 = random();
      const z1 = Math.sqrt(-2 * Math.log(u2)) * Math.cos(2 * Math.PI * v2);

      let x = Math.cos(theta);
      let y = Math.sin(theta);
      if (label === 1) {
        x = 1 - x;
        y = 0.5 - y;
      }
      rows.push({features: [x + noise * z0, y + noise * z1], label});
    }
  }

  for (let index = rows.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [rows[index], rows[target]] = [rows[target], rows[index]];
  }
  return rows;
}

function stratifiedHoldout(rows, {seed = 19, testPerClass = 45} = {}) {
  const random = mulberry32(seed);
  const trainingIndices = [];
  const testIndices = [];
  const classes = [...new Set(rows.map(row => row.label))];

  for (const label of classes) {
    const indices = rows.map((row, index) => row.label === label ? index : -1).filter(index => index >= 0);
    for (let index = indices.length - 1; index > 0; index -= 1) {
      const target = Math.floor(random() * (index + 1));
      [indices[index], indices[target]] = [indices[target], indices[index]];
    }
    testIndices.push(...indices.slice(0, testPerClass));
    trainingIndices.push(...indices.slice(testPerClass));
  }

  trainingIndices.sort((a, b) => a - b);
  testIndices.sort((a, b) => a - b);
  const select = indices => indices.map(index => rows[index]);
  return {training: select(trainingIndices), test: select(testIndices)};
}

function accuracy(model, rows) {
  const correct = rows.filter(row => model.predict(row.features) === row.label).length;
  return correct / rows.length;
}

function makeNativeEnsemble() {
  return createNativeKnnDecisionTreeEnsemble({
    knnOptions: {nNeighbors: 3, metric: "euclidean", weights: "distance"},
    decisionTreeOptions: {maxDepth: 3}
  });
}

test("native KNN + Decision Tree ensemble improves aggregate accuracy across deterministic holdouts", () => {
  const totals = {knn:0, decisionTree:0, ensemble:0, predictions:0};

  for (let seed = 0; seed < 40; seed += 1) {
    const {training, test: holdout} = stratifiedHoldout(
      makeTwoMoonsDataset({seed, noise:0.3})
    );
    const features = training.map(row => row.features);
    const labels = training.map(row => row.label);
    const knn = new KNearestNeighborsClassifier({
      nNeighbors:3, metric:"euclidean", weights:"distance"
    }).fit(features, labels);
    const decisionTree = new DecisionTreeClassifier({maxDepth:2}).fit(features, labels);
    const ensemble = createNativeKnnDecisionTreeEnsemble({
      knnOptions:{nNeighbors:3, metric:"euclidean", weights:"distance"},
      decisionTreeOptions:{maxDepth:2}
    }).fit(features, labels);

    for (const row of holdout) {
      if (knn.predict(row.features) === row.label) totals.knn += 1;
      if (decisionTree.predict(row.features) === row.label) totals.decisionTree += 1;
      if (ensemble.predict(row.features) === row.label) totals.ensemble += 1;
      totals.predictions += 1;
    }
  }

  const metrics = {
    knnCorrect: totals.knn,
    decisionTreeCorrect: totals.decisionTree,
    ensembleCorrect: totals.ensemble,
    knnAccuracy: totals.knn / totals.predictions,
    decisionTreeAccuracy: totals.decisionTree / totals.predictions,
    ensembleAccuracy: totals.ensemble / totals.predictions,
    holdoutPredictions: totals.predictions,
    datasets: 40
  };
  assert.deepEqual(
    [metrics.knnCorrect, metrics.decisionTreeCorrect, metrics.ensembleCorrect],
    [3213, 3176, 3225]
  );
  assert.equal(totals.predictions, 3600);
  assert.ok(
    metrics.ensembleAccuracy - Math.max(metrics.knnAccuracy, metrics.decisionTreeAccuracy) >= 0.003,
    "aggregate holdout metrics: " + JSON.stringify(metrics)
  );
});

test("returns normalized class probabilities and deterministic tie ordering", () => {
  const model = makeNativeEnsemble().fit(
    [[0,0],[0,1],[1,0],[1,1],[0.1,0.1],[0.9,0.9]],
    ["near-origin","mixed","mixed","far-corner","near-origin","far-corner"]
  );
  const probabilities = model.predictProba([0.05,0.05]);
  assert.equal(probabilities.length, 3);
  assert.ok(probabilities.every(item => Number.isFinite(item.probability) && item.probability >= 0 && item.probability <= 1));
  assert.ok(Math.abs(probabilities.reduce((sum,item) => sum + item.probability, 0) - 1) < 1e-9);
  assert.equal(model.predict([0.05,0.05]), probabilities[0].label);
  assert.deepEqual(model.stats().estimators.map(item => item.id), ["knn","decision-tree"]);
});

test("does not predict before fitting and rejects malformed feature input", () => {
  const model = makeNativeEnsemble();
  assert.throws(() => model.predict([0,0]), /Call fit/);
  assert.throws(() => model.fit([[0,0],[1]], ["a","b"]), /rectangular matrix/);
  assert.throws(() => model.fit([[0,0],[1,1]], ["a"]), /matching the number of samples/);
  assert.throws(() => model.fit([[0,0],[1,1]], ["only-one","only-one"]), /at least two classes/);
});

test("fails closed when a child model returns invalid or incomplete probabilities", () => {
  const invalidModels = [
    [{label:"a",probability:0.7},{label:"b",probability:0.7}],
    [{label:"a",probability:1}],
    [{label:"a",probability:0.5},{label:"a",probability:0.5}]
  ];

  for (const [index, probabilities] of invalidModels.entries()) {
    const bad = {fit() { return this; }, predictProba() { return probabilities; }};
    const good = new KNearestNeighborsClassifier({nNeighbors:1});
    const model = new ProbabilityAveragingEnsemble({
      estimators: [{id:"good",estimator:good},{id:"bad-"+index,estimator:bad}]
    }).fit([[0],[1]],["a","b"]);
    assert.throws(() => model.predictProba([0.2]), /probability|cover all classes/i);
  }
});

test("fit failure invalidates the ensemble instead of exposing a partial model", () => {
  let shouldFail = false;
  const failing = {
    fit() { if (shouldFail) throw new Error("injected-fit-failure"); return this; },
    predictProba() { return [{label:"a",probability:1}]; }
  };
  const model = new ProbabilityAveragingEnsemble({
    estimators: [
      {id:"good",estimator:new KNearestNeighborsClassifier({nNeighbors:1})},
      {id:"injected",estimator:failing}
    ]
  });
  model.fit([[0],[1]],["a","b"]);
  assert.equal(model.stats().fitted,true);
  shouldFail = true;
  assert.throws(() => model.fit([[0],[1]],["a","b"]), /failed to fit/);
  assert.equal(model.stats().fitted,false);
  assert.throws(() => model.predict([0.2]), /Call fit/);
});

test("bounds estimator count and rejects duplicate IDs or invalid weights", () => {
  assert.throws(() => new ProbabilityAveragingEnsemble({
    estimators: [{id:"x",estimator:new KNearestNeighborsClassifier()},{id:"x",estimator:new DecisionTreeClassifier()}]
  }), /duplicate estimator id/);
  assert.throws(() => new ProbabilityAveragingEnsemble({
    estimators: [{id:"x",estimator:new KNearestNeighborsClassifier(),weight:0},{id:"y",estimator:new DecisionTreeClassifier()}]
  }), /finite and positive/);
  assert.throws(() => new ProbabilityAveragingEnsemble({
    estimators: Array.from({length:9},(_,i)=>({id:"m"+i,estimator:new KNearestNeighborsClassifier()}))
  }), /configured bound/);
  assert.throws(() => new ProbabilityAveragingEnsemble({
    estimators: [{id:"x",estimator:new KNearestNeighborsClassifier()},{id:"y",estimator:new DecisionTreeClassifier()}],
    maxEstimators: 100
  }), /between 2 and 32/);
});

test("normalizes very large finite weights without overflow", () => {
  const model = new ProbabilityAveragingEnsemble({
    estimators: [
      {id:"knn",estimator:new KNearestNeighborsClassifier({nNeighbors:1}),weight:1e308},
      {id:"tree",estimator:new DecisionTreeClassifier(),weight:1e308}
    ]
  }).fit([[0],[1]],["a","b"]);
  const result = model.predictProba([0.1]);
  assert.ok(result.every(item => Number.isFinite(item.probability)));
  assert.ok(Math.abs(result.reduce((sum,item) => sum + item.probability,0)-1)<1e-9);
});
