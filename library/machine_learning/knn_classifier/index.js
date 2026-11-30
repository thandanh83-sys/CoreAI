import { assertFeatureMatrix, assertLabels, euclideanDistance } from "../shared.js";

function manhattanDistance(left, right) {
  return left.reduce((sum, value, index) => sum + Math.abs(value - right[index]), 0);
}

export class KNearestNeighborsClassifier {
  constructor({ nNeighbors = 3, metric = "euclidean", weights = "uniform" } = {}) {
    if (!Number.isInteger(nNeighbors) || nNeighbors < 1) throw new RangeError("nNeighbors must be a positive integer");
    if (!["euclidean", "manhattan"].includes(metric)) throw new RangeError("metric must be euclidean or manhattan");
    if (!["uniform", "distance"].includes(weights)) throw new RangeError("weights must be uniform or distance");
    this.nNeighbors = nNeighbors;
    this.metric = metric;
    this.weights = weights;
    this.features = [];
    this.labels = [];
    this.classes = [];
    this.fitted = false;
  }

  fit(features, labels) {
    this.features = assertFeatureMatrix(features);
    this.labels = assertLabels(labels, this.features.length);
    this.featureCount = this.features[0].length;
    this.classes = [...new Set(this.labels)];
    this.fitted = true;
    return this;
  }

  _validateQuery(query) {
    if (!this.fitted) throw new Error("Call fit() before prediction");
    if (!Array.isArray(query) || query.length !== this.featureCount ||
        !query.every(value => typeof value === "number" && Number.isFinite(value))) {
      throw new TypeError("query must be a finite feature vector matching the fitted feature count");
    }
  }

  kneighbors(query, { k = this.nNeighbors } = {}) {
    this._validateQuery(query);
    if (!Number.isInteger(k) || k < 1) throw new RangeError("k must be a positive integer");
    const distance = this.metric === "euclidean" ? euclideanDistance : manhattanDistance;
    return this.features.map((row, index) => ({
      index,
      label: this.labels[index],
      distance: distance(query, row)
    })).sort((a, b) => a.distance - b.distance || a.index - b.index).slice(0, Math.min(k, this.features.length));
  }

  predictProba(query) {
    const neighbors = this.kneighbors(query);
    const zeroDistance = neighbors.filter(neighbor => neighbor.distance === 0);
    const votingNeighbors = this.weights === "distance" && zeroDistance.length ? zeroDistance : neighbors;
    const scores = new Map(this.classes.map(label => [label, 0]));
    for (const neighbor of votingNeighbors) {
      const weight = this.weights === "distance" && neighbor.distance > 0 ? 1 / neighbor.distance : 1;
      scores.set(neighbor.label, scores.get(neighbor.label) + weight);
    }
    const total = [...scores.values()].reduce((sum, value) => sum + value, 0);
    return this.classes.map(label => ({
      label,
      probability: scores.get(label) / total
    })).sort((a, b) => b.probability - a.probability ||
      this.classes.indexOf(a.label) - this.classes.indexOf(b.label));
  }

  predict(input) {
    const single = !Array.isArray(input?.[0]);
    const queries = single ? [input] : input;
    if (!Array.isArray(queries)) throw new TypeError("input must be a feature vector or a matrix");
    const predictions = queries.map(query => this.predictProba(query)[0].label);
    return single ? predictions[0] : predictions;
  }

  stats() {
    return { fitted: this.fitted, samples: this.features.length, features: this.featureCount || 0, classes: [...this.classes] };
  }
}

export default KNearestNeighborsClassifier;
