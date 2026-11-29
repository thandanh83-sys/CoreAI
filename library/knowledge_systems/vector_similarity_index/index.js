import { assertFeatureMatrix } from "../../machine_learning/shared.js";

function norm(vector) {
  return Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
}

function dot(left, right) {
  return left.reduce((sum, value, index) => sum + value * right[index], 0);
}

function idKey(id) {
  if (!(typeof id === "string" && id.length > 0) &&
      !(typeof id === "number" && Number.isFinite(id))) {
    throw new TypeError("record id must be a non-empty string or finite number");
  }
  return typeof id + ":" + String(id);
}

export class VectorSimilarityIndex {
  constructor({ dimension = null, metric = "cosine" } = {}) {
    if (dimension !== null && (!Number.isInteger(dimension) || dimension < 1)) {
      throw new RangeError("dimension must be a positive integer or null");
    }
    if (!["cosine", "dot", "euclidean"].includes(metric)) {
      throw new RangeError("metric must be cosine, dot or euclidean");
    }
    this.dimension = dimension;
    this.metric = metric;
    this.records = new Map();
  }

  upsert(record) {
    if (!record || typeof record !== "object" || Array.isArray(record)) throw new TypeError("record must be an object");
    const key = idKey(record.id);
    const vector = assertFeatureMatrix([record.vector], "vector")[0];
    if (this.dimension === null) this.dimension = vector.length;
    if (vector.length !== this.dimension) throw new TypeError("vector dimension does not match index");
    const metadata = record.metadata === undefined ? {} : record.metadata;
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
      throw new TypeError("metadata must be an object");
    }
    this.records.set(key, { id: record.id, vector: [...vector], metadata: { ...metadata } });
    return this;
  }

  addMany(records) {
    if (!Array.isArray(records)) throw new TypeError("records must be an array");
    records.forEach(record => this.upsert(record));
    return this;
  }

  remove(id) {
    return this.records.delete(idKey(id));
  }

  clear() {
    this.records.clear();
    return this;
  }

  search(queryVector, { limit = 10, filter = null } = {}) {
    if (this.dimension === null) return [];
    const query = assertFeatureMatrix([queryVector], "queryVector")[0];
    if (query.length !== this.dimension) throw new TypeError("query vector dimension does not match index");
    if (!Number.isInteger(limit) || limit < 0) throw new RangeError("limit must be a non-negative integer");
    if (filter !== null && typeof filter !== "function") throw new TypeError("filter must be a function or null");
    if (limit === 0) return [];

    const queryNorm = norm(query);
    const results = [];
    for (const record of this.records.values()) {
      if (filter && !filter(record.metadata, record.id)) continue;
      const product = dot(query, record.vector);
      const distance = this.metric === "cosine"
        ? (queryNorm && norm(record.vector) ? 1 - product / (queryNorm * norm(record.vector)) : 1)
        : this.metric === "euclidean"
          ? Math.sqrt(record.vector.reduce((sum, value, index) => sum + (value - query[index]) ** 2, 0))
          : -product;
      const score = this.metric === "euclidean" ? -distance : this.metric === "dot" ? product : 1 - distance;
      results.push({ id: record.id, score, distance, metadata: { ...record.metadata } });
    }
    return results.sort((a, b) => b.score - a.score || idKey(a.id).localeCompare(idKey(b.id))).slice(0, limit);
  }

  stats() {
    return { records: this.records.size, dimension: this.dimension, metric: this.metric };
  }
}

export default VectorSimilarityIndex;
