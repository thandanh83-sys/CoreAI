import { assertFeatureMatrix, makeSeededRandom, squaredDistance } from "../shared.js";

export class KMeansClustering {
  constructor({ nClusters = 2, maxIterations = 100, tolerance = 1e-4, seed = 42 } = {}) {
    if (!Number.isInteger(nClusters) || nClusters < 1) throw new RangeError("nClusters must be a positive integer");
    if (!Number.isInteger(maxIterations) || maxIterations < 1) throw new RangeError("maxIterations must be a positive integer");
    if (!Number.isFinite(tolerance) || tolerance < 0) throw new RangeError("tolerance must be non-negative");
    this.nClusters = nClusters;
    this.maxIterations = maxIterations;
    this.tolerance = tolerance;
    this.seed = seed;
    this.centroids = [];
    this.labels = [];
    this.fitted = false;
  }

  _initialize(data, random) {
    const centers = [data[Math.floor(random() * data.length)].slice()];
    while (centers.length < this.nClusters) {
      const distances = data.map(point => Math.min(...centers.map(center => squaredDistance(point, center))));
      const total = distances.reduce((sum, value) => sum + value, 0);
      if (total === 0) {
        const candidate = data.find(point => !centers.some(center => squaredDistance(point, center) === 0));
        centers.push((candidate || data[centers.length % data.length]).slice());
        continue;
      }
      let threshold = random() * total;
      let selected = distances.length - 1;
      for (let index = 0; index < distances.length; index += 1) {
        threshold -= distances[index];
        if (threshold <= 0) {
          selected = index;
          break;
        }
      }
      centers.push(data[selected].slice());
    }
    return centers;
  }

  _assign(data, centroids) {
    return data.map(point => {
      let bestIndex = 0;
      let bestDistance = squaredDistance(point, centroids[0]);
      for (let index = 1; index < centroids.length; index += 1) {
        const distance = squaredDistance(point, centroids[index]);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = index;
        }
      }
      return bestIndex;
    });
  }

  fit(features) {
    const data = assertFeatureMatrix(features);
    if (data.length < this.nClusters) throw new RangeError("nClusters cannot exceed the number of samples");
    const random = makeSeededRandom(this.seed);
    let centroids = this._initialize(data, random);
    let converged = false;
    let iterations = 0;

    for (let iteration = 0; iteration < this.maxIterations; iteration += 1) {
      const assignments = this._assign(data, centroids);
      const sums = Array.from({ length: this.nClusters }, () => Array(data[0].length).fill(0));
      const counts = Array(this.nClusters).fill(0);
      assignments.forEach((cluster, rowIndex) => {
        counts[cluster] += 1;
        data[rowIndex].forEach((value, column) => { sums[cluster][column] += value; });
      });

      const nextCentroids = centroids.map((oldCenter, cluster) => {
        if (counts[cluster] === 0) return oldCenter.slice();
        return sums[cluster].map(value => value / counts[cluster]);
      });
      const maxShift = Math.max(...centroids.map((center, index) =>
        Math.sqrt(squaredDistance(center, nextCentroids[index]))));
      centroids = nextCentroids;
      iterations = iteration + 1;
      if (maxShift <= this.tolerance) {
        converged = true;
        break;
      }
    }

    const labels = this._assign(data, centroids);
    const inertia = data.reduce((sum, point, index) => sum + squaredDistance(point, centroids[labels[index]]), 0);
    this.centroids = centroids.map(center => center.slice());
    this.labels = labels;
    this.inertia = inertia;
    this.iterations = iterations;
    this.converged = converged;
    this.featureCount = data[0].length;
    this.fitted = true;
    return this;
  }

  predict(features) {
    if (!this.fitted) throw new Error("Call fit() before prediction");
    const data = assertFeatureMatrix(features);
    if (data[0].length !== this.featureCount) throw new TypeError("Feature count does not match fitted data");
    return this._assign(data, this.centroids);
  }

  fitPredict(features) {
    this.fit(features);
    return [...this.labels];
  }

  stats() {
    return {
      fitted: this.fitted,
      clusters: this.nClusters,
      samples: this.labels.length,
      inertia: this.inertia ?? null,
      iterations: this.iterations ?? 0,
      converged: this.converged ?? false
    };
  }
}

export default KMeansClustering;
