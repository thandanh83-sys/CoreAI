import { assertFeatureMatrix, assertLabels } from "../shared.js";

function impurity(counts, total) {
  if (!total) return 0;
  let squared = 0;
  for (const count of counts.values()) {
    const probability = count / total;
    squared += probability * probability;
  }
  return 1 - squared;
}

function increment(map, key, amount) {
  map.set(key, (map.get(key) || 0) + amount);
}

export class DecisionTreeClassifier {
  constructor({
    maxDepth = 6,
    minSamplesSplit = 2,
    minSamplesLeaf = 1,
    minImpurityDecrease = 1e-9
  } = {}) {
    if (!Number.isInteger(maxDepth) || maxDepth < 0) throw new RangeError("maxDepth must be a non-negative integer");
    if (!Number.isInteger(minSamplesSplit) || minSamplesSplit < 2) throw new RangeError("minSamplesSplit must be at least 2");
    if (!Number.isInteger(minSamplesLeaf) || minSamplesLeaf < 1) throw new RangeError("minSamplesLeaf must be positive");
    if (!Number.isFinite(minImpurityDecrease) || minImpurityDecrease < 0) {
      throw new RangeError("minImpurityDecrease must be non-negative");
    }
    this.maxDepth = maxDepth;
    this.minSamplesSplit = minSamplesSplit;
    this.minSamplesLeaf = minSamplesLeaf;
    this.minImpurityDecrease = minImpurityDecrease;
    this.root = null;
    this.fitted = false;
  }

  fit(features, labels) {
    const data = assertFeatureMatrix(features);
    const targets = assertLabels(labels, data.length);
    this.featureCount = data[0].length;
    this.sampleCount = data.length;
    this.classes = [...new Set(targets)];
    this.root = this._build(data, targets, 0);
    this.fitted = true;
    return this;
  }

  _leaf(labels) {
    const counts = new Map();
    labels.forEach(label => increment(counts, label, 1));
    const probabilities = this.classes.map(label => ({
      label,
      probability: (counts.get(label) || 0) / labels.length
    }));
    return { type: "leaf", prediction: probabilities.reduce((best, item) =>
      item.probability > best.probability ? item : best, probabilities[0]).label, probabilities };
  }

  _build(data, labels, depth) {
    const counts = new Map();
    labels.forEach(label => increment(counts, label, 1));
    const parentImpurity = impurity(counts, labels.length);
    if (depth >= this.maxDepth || labels.length < this.minSamplesSplit ||
        counts.size <= 1 || parentImpurity <= 0) {
      return this._leaf(labels);
    }

    let best = null;
    for (let feature = 0; feature < this.featureCount; feature += 1) {
      const ordered = data.map((row, index) => ({ value: row[feature], label: labels[index], index }))
        .sort((a, b) => a.value - b.value || a.index - b.index);
      const leftCounts = new Map();
      const rightCounts = new Map(counts);

      for (let split = 0; split < ordered.length - 1; split += 1) {
        const current = ordered[split];
        increment(leftCounts, current.label, 1);
        increment(rightCounts, current.label, -1);
        if (leftCounts.get(current.label) === 0) leftCounts.delete(current.label);
        const leftSize = split + 1;
        const rightSize = ordered.length - leftSize;
        if (leftSize < this.minSamplesLeaf || rightSize < this.minSamplesLeaf) continue;
        if (current.value === ordered[split + 1].value) continue;

        const threshold = current.value + (ordered[split + 1].value - current.value) / 2;
        const gain = parentImpurity -
          (leftSize / labels.length) * impurity(leftCounts, leftSize) -
          (rightSize / labels.length) * impurity(rightCounts, rightSize);

        if (gain > this.minImpurityDecrease &&
            (!best || gain > best.gain + 1e-12 ||
             (Math.abs(gain - best.gain) <= 1e-12 &&
              (feature < best.feature || (feature === best.feature && threshold < best.threshold))))) {
          best = { feature, threshold, gain };
        }
      }
    }

    if (!best) return this._leaf(labels);
    const leftData = [], leftLabels = [], rightData = [], rightLabels = [];
    data.forEach((row, index) => {
      if (row[best.feature] <= best.threshold) {
        leftData.push(row); leftLabels.push(labels[index]);
      } else {
        rightData.push(row); rightLabels.push(labels[index]);
      }
    });
    if (!leftData.length || !rightData.length) return this._leaf(labels);
    return {
      type: "split",
      feature: best.feature,
      threshold: best.threshold,
      gain: best.gain,
      left: this._build(leftData, leftLabels, depth + 1),
      right: this._build(rightData, rightLabels, depth + 1)
    };
  }

  _leafFor(row) {
    if (!this.fitted) throw new Error("Call fit() before prediction");
    if (!Array.isArray(row) || row.length !== this.featureCount ||
        !row.every(value => typeof value === "number" && Number.isFinite(value))) {
      throw new TypeError("row must be a finite feature vector matching the fitted feature count");
    }
    let node = this.root;
    while (node.type === "split") node = row[node.feature] <= node.threshold ? node.left : node.right;
    return node;
  }

  predictProba(input) {
    const single = !Array.isArray(input?.[0]);
    const rows = single ? [input] : input;
    const result = rows.map(row => this._leafFor(row).probabilities.map(item => ({ ...item })));
    return single ? result[0] : result;
  }

  predict(input) {
    const single = !Array.isArray(input?.[0]);
    const rows = single ? [input] : input;
    const result = rows.map(row => this._leafFor(row).prediction);
    return single ? result[0] : result;
  }

  exportTree() {
    if (!this.fitted) throw new Error("Call fit() before exportTree()");
    return structuredClone(this.root);
  }

  stats() {
    return { fitted: this.fitted, samples: this.sampleCount || 0, features: this.featureCount || 0, classes: [...this.classes] };
  }
}

export default DecisionTreeClassifier;
