import { assertFeatureMatrix, assertLabels } from "../shared.js";
import { KNearestNeighborsClassifier } from "../knn_classifier/index.js";
import { DecisionTreeClassifier } from "../decision_tree_classifier/index.js";

const DEFAULT_MAX_ESTIMATORS = 8;
const HARD_MAX_ESTIMATORS = 32;
const PROBABILITY_SUM_TOLERANCE = 1e-6;

function normalizeEstimators(estimators, maxEstimators) {
  if (!Array.isArray(estimators) || estimators.length < 2) {
    throw new TypeError("estimators must contain at least two model entries");
  }
  if (!Number.isInteger(maxEstimators) || maxEstimators < 2 || maxEstimators > HARD_MAX_ESTIMATORS) {
    throw new RangeError("maxEstimators must be an integer between 2 and " + HARD_MAX_ESTIMATORS);
  }
  if (estimators.length > maxEstimators) {
    throw new RangeError("estimator count exceeds the configured bound");
  }

  const ids = new Set();
  const normalized = estimators.map(entry => {
    if (!entry || typeof entry.id !== "string" || !entry.id.trim()) {
      throw new TypeError("each estimator needs a non-empty id");
    }
    if (ids.has(entry.id)) throw new Error("duplicate estimator id: " + entry.id);
    ids.add(entry.id);

    if (!entry.estimator || typeof entry.estimator.fit !== "function" ||
        typeof entry.estimator.predictProba !== "function") {
      throw new TypeError("estimator " + entry.id + " must implement fit() and predictProba()");
    }

    const weight = entry.weight === undefined ? 1 : entry.weight;
    if (typeof weight !== "number" || !Number.isFinite(weight) || weight <= 0) {
      throw new RangeError("estimator weight must be finite and positive");
    }
    return {id: entry.id, estimator: entry.estimator, weight};
  });

  // Scale before summing so several very large, but finite, weights cannot overflow.
  const maximumWeight = Math.max(...normalized.map(entry => entry.weight));
  const scaledTotal = normalized.reduce((sum, entry) => sum + entry.weight / maximumWeight, 0);
  return normalized.map(entry => ({
    ...entry,
    normalizedWeight: (entry.weight / maximumWeight) / scaledTotal
  }));
}

export class ProbabilityAveragingEnsemble {
  constructor({estimators, maxEstimators = DEFAULT_MAX_ESTIMATORS} = {}) {
    this.estimators = normalizeEstimators(estimators, maxEstimators);
    this.maxEstimators = maxEstimators;
    this.fitted = false;
    this.classes = [];
    this.featureCount = 0;
  }

  fit(features, labels) {
    const matrix = assertFeatureMatrix(features);
    const targets = assertLabels(labels, matrix.length);
    const classes = [...new Set(targets)];
    if (classes.length < 2) throw new RangeError("at least two classes are required");

    // Invalidate the previous fitted state before mutating child estimators.
    this.fitted = false;
    this.classes = [];
    this.featureCount = 0;

    for (const entry of this.estimators) {
      try {
        entry.estimator.fit(matrix, targets);
      } catch (error) {
        throw new Error("ensemble estimator " + entry.id + " failed to fit", {cause: error});
      }
    }

    this.classes = classes;
    this.featureCount = matrix[0].length;
    this.fitted = true;
    return this;
  }

  predictProba(row) {
    if (!this.fitted) throw new Error("Call fit() before prediction");
    const query = assertFeatureMatrix([row], "row")[0];
    if (query.length !== this.featureCount) {
      throw new TypeError("query feature count does not match fitted estimators");
    }

    const scores = new Map(this.classes.map(label => [label, 0]));
    for (const entry of this.estimators) {
      let results;
      try {
        results = entry.estimator.predictProba(query);
      } catch (error) {
        throw new Error("ensemble estimator " + entry.id + " failed to predict", {cause: error});
      }
      if (!Array.isArray(results) || results.length !== this.classes.length) {
        throw new TypeError("estimator " + entry.id + " must return one probability for every fitted class");
      }

      const seen = new Set();
      let probabilityTotal = 0;
      for (const item of results) {
        if (!item || !this.classes.includes(item.label) || seen.has(item.label) ||
            typeof item.probability !== "number" || !Number.isFinite(item.probability) ||
            item.probability < 0 || item.probability > 1) {
          throw new TypeError("estimator " + entry.id + " returned an invalid class probability");
        }
        seen.add(item.label);
        probabilityTotal += item.probability;
      }

      if (seen.size !== this.classes.length ||
          Math.abs(probabilityTotal - 1) > PROBABILITY_SUM_TOLERANCE) {
        throw new RangeError("estimator " + entry.id + " probabilities must cover all classes and sum to 1");
      }

      for (const item of results) {
        scores.set(item.label, scores.get(item.label) + entry.normalizedWeight * item.probability);
      }
    }

    return this.classes
      .map(label => ({label, probability: scores.get(label)}))
      .sort((left, right) => right.probability - left.probability ||
        this.classes.indexOf(left.label) - this.classes.indexOf(right.label));
  }

  predict(row) {
    return this.predictProba(row)[0].label;
  }

  stats() {
    return {
      fitted: this.fitted,
      featureCount: this.featureCount,
      classes: [...this.classes],
      maxEstimators: this.maxEstimators,
      estimators: this.estimators.map(entry => ({
        id: entry.id,
        weight: entry.weight,
        normalizedWeight: entry.normalizedWeight
      }))
    };
  }
}

export function createNativeKnnDecisionTreeEnsemble({
  knnOptions = {},
  decisionTreeOptions = {},
  estimatorWeights = {}
} = {}) {
  return new ProbabilityAveragingEnsemble({
    estimators: [
      {
        id: "knn",
        estimator: new KNearestNeighborsClassifier(knnOptions),
        weight: estimatorWeights.knn ?? 1
      },
      {
        id: "decision-tree",
        estimator: new DecisionTreeClassifier(decisionTreeOptions),
        weight: estimatorWeights.decisionTree ?? 1
      }
    ]
  });
}

export default ProbabilityAveragingEnsemble;
