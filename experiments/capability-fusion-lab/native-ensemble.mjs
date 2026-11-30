function validateFeatureMatrix(features) {
  if (!Array.isArray(features) || features.length === 0) throw new TypeError("features must be a non-empty matrix");
  const width = Array.isArray(features[0]) ? features[0].length : 0;
  if (!width) throw new TypeError("feature rows must be non-empty arrays");
  for (const row of features) {
    if (!Array.isArray(row) || row.length !== width ||
        !row.every(value => typeof value === "number" && Number.isFinite(value))) {
      throw new TypeError("features must be a rectangular matrix of finite numbers");
    }
  }
  return width;
}

export class ProbabilityAveragingEnsemble {
  constructor({ estimators, maxEstimators = 8 } = {}) {
    if (!Array.isArray(estimators) || estimators.length < 2) {
      throw new TypeError("estimators must contain at least two model entries");
    }
    if (!Number.isInteger(maxEstimators) || maxEstimators < 2 || estimators.length > maxEstimators) {
      throw new RangeError("estimator count exceeds the configured bound");
    }
    const ids = new Set();
    this.estimators = estimators.map((entry, index) => {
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
        throw new RangeError("estimator weight must be a finite positive number");
      }
      return {id: entry.id, estimator: entry.estimator, weight};
    });
    this.fitted = false;
    this.classes = [];
    this.featureCount = 0;
  }

  fit(features, labels) {
    const width = validateFeatureMatrix(features);
    if (!Array.isArray(labels) || labels.length !== features.length ||
        !labels.every(label => typeof label === "string" || typeof label === "number" || typeof label === "boolean")) {
      throw new TypeError("labels must match feature rows and contain scalar class labels");
    }
    const classes = [...new Set(labels)];
    if (classes.length < 2) throw new RangeError("at least two classes are required");

    this.fitted = false;
    for (const entry of this.estimators) {
      try {
        entry.estimator.fit(features, labels);
      } catch (error) {
        throw new Error("ensemble estimator " + entry.id + " failed to fit", {cause: error});
      }
    }
    this.featureCount = width;
    this.classes = classes;
    this.fitted = true;
    return this;
  }

  predictProba(row) {
    if (!this.fitted) throw new Error("Call fit() before prediction");
    validateFeatureMatrix([row]);
    if (row.length !== this.featureCount) {
      throw new TypeError("query feature count does not match fitted estimators");
    }

    const scores = new Map(this.classes.map(label => [label, 0]));
    const totalWeight = this.estimators.reduce((sum, entry) => sum + entry.weight, 0);
    for (const entry of this.estimators) {
      let results;
      try {
        results = entry.estimator.predictProba(row);
      } catch (error) {
        throw new Error("ensemble estimator " + entry.id + " failed to predict", {cause: error});
      }
      if (!Array.isArray(results) || results.length === 0) {
        throw new TypeError("estimator " + entry.id + " returned an empty probability list");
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
      if (probabilityTotal <= 0 || Math.abs(probabilityTotal - 1) > 1e-6) {
        throw new RangeError("estimator " + entry.id + " probabilities must sum to 1");
      }
      for (const item of results) {
        scores.set(item.label, scores.get(item.label) + entry.weight * item.probability / totalWeight);
      }
    }
    return this.classes.map(label => ({label, probability: scores.get(label)}))
      .sort((a,b) => b.probability - a.probability || this.classes.indexOf(a.label) - this.classes.indexOf(b.label));
  }

  predict(row) {
    return this.predictProba(row)[0].label;
  }

  stats() {
    return {
      fitted: this.fitted,
      featureCount: this.featureCount,
      classes: [...this.classes],
      estimators: this.estimators.map(entry => ({id: entry.id, weight: entry.weight}))
    };
  }
}
