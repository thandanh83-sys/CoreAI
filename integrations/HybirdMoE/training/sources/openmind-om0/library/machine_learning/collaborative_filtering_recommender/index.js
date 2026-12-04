function idKey(value, name) {
  if (!(typeof value === "string" && value.length > 0) &&
      !(typeof value === "number" && Number.isFinite(value))) {
    throw new TypeError(name + " must be a non-empty string or finite number");
  }
  return typeof value + ":" + String(value);
}

export class CollaborativeFilteringRecommender {
  constructor({ maxNeighbors = 30, minSimilarity = 0 } = {}) {
    if (!Number.isInteger(maxNeighbors) || maxNeighbors < 1) throw new RangeError("maxNeighbors must be positive");
    if (!Number.isFinite(minSimilarity) || minSimilarity < 0 || minSimilarity > 1) {
      throw new RangeError("minSimilarity must be in [0, 1]");
    }
    this.maxNeighbors = maxNeighbors;
    this.minSimilarity = minSimilarity;
    this.users = new Map();
    this.items = new Map();
    this.fitted = false;
  }

  fit(ratings) {
    if (!Array.isArray(ratings) || ratings.length === 0) throw new TypeError("ratings must be a non-empty array");
    const users = new Map();
    const items = new Map();
    const seen = new Set();
    let total = 0;
    let minimum = Infinity;
    let maximum = -Infinity;

    for (const entry of ratings) {
      if (!entry || typeof entry !== "object" || !Number.isFinite(entry.rating)) {
        throw new TypeError("each rating must include finite userId, itemId and rating values");
      }
      const userKey = idKey(entry.userId, "userId");
      const itemKey = idKey(entry.itemId, "itemId");
      const pairKey = userKey + "|" + itemKey;
      if (seen.has(pairKey)) throw new Error("duplicate user/item rating pair");
      seen.add(pairKey);

      if (!users.has(userKey)) users.set(userKey, { id: entry.userId, ratings: new Map() });
      users.get(userKey).ratings.set(itemKey, { id: entry.itemId, rating: entry.rating });
      items.set(itemKey, entry.itemId);
      total += entry.rating;
      minimum = Math.min(minimum, entry.rating);
      maximum = Math.max(maximum, entry.rating);
    }

    this.users = users;
    this.items = items;
    this.globalMean = total / ratings.length;
    this.minRating = minimum;
    this.maxRating = maximum;
    this.userMeans = new Map();
    for (const [key, user] of users) {
      const values = [...user.ratings.values()].map(entry => entry.rating);
      this.userMeans.set(key, values.reduce((sum, value) => sum + value, 0) / values.length);
    }
    this.fitted = true;
    return this;
  }

  _similarity(left, right) {
    const shared = [];
    for (const [itemKey, leftEntry] of left.ratings) {
      const rightEntry = right.ratings.get(itemKey);
      if (rightEntry) shared.push([leftEntry.rating, rightEntry.rating]);
    }
    if (!shared.length) return 0;
    const leftMean = this.userMeans.get(idKey(left.id, "userId"));
    const rightMean = this.userMeans.get(idKey(right.id, "userId"));
    let dot = 0, leftNorm = 0, rightNorm = 0;
    for (const [leftRating, rightRating] of shared) {
      const a = leftRating - leftMean;
      const b = rightRating - rightMean;
      dot += a * b;
      leftNorm += a * a;
      rightNorm += b * b;
    }
    const denominator = Math.sqrt(leftNorm * rightNorm);
    return denominator > 0 ? dot / denominator : 0;
  }

  _requireFitted() {
    if (!this.fitted) throw new Error("Call fit() before recommendation");
  }

  predictRating(userId, itemId) {
    this._requireFitted();
    const userKey = idKey(userId, "userId");
    const itemKey = idKey(itemId, "itemId");
    const user = this.users.get(userKey);
    if (!user) return this.globalMean;
    const known = user.ratings.get(itemKey);
    if (known) return known.rating;

    const neighbors = [];
    for (const [otherKey, other] of this.users) {
      if (otherKey === userKey || !other.ratings.has(itemKey)) continue;
      const similarity = this._similarity(user, other);
      if (Math.abs(similarity) >= this.minSimilarity && similarity !== 0) {
        neighbors.push({ user: other, similarity, mean: this.userMeans.get(otherKey) });
      }
    }
    neighbors.sort((a, b) => Math.abs(b.similarity) - Math.abs(a.similarity) ||
      idKey(a.user.id, "userId").localeCompare(idKey(b.user.id, "userId")));

    const selected = neighbors.slice(0, this.maxNeighbors);
    const denominator = selected.reduce((sum, neighbor) => sum + Math.abs(neighbor.similarity), 0);
    if (!denominator) return this.userMeans.get(userKey);

    const weightedDeviation = selected.reduce((sum, neighbor) => {
      const neighborRating = neighbor.user.ratings.get(itemKey).rating;
      return sum + neighbor.similarity * (neighborRating - neighbor.mean);
    }, 0) / denominator;
    const prediction = this.userMeans.get(userKey) + weightedDeviation;
    return Math.min(this.maxRating, Math.max(this.minRating, prediction));
  }

  recommend(userId, { limit = 10 } = {}) {
    this._requireFitted();
    if (!Number.isInteger(limit) || limit < 0) throw new RangeError("limit must be a non-negative integer");
    const userKey = idKey(userId, "userId");
    const user = this.users.get(userKey);
    if (!user || limit === 0) return [];
    return [...this.items.entries()]
      .filter(([itemKey]) => !user.ratings.has(itemKey))
      .map(([itemKey, itemId]) => ({
        itemId,
        predictedRating: this.predictRating(userId, itemId)
      }))
      .sort((a, b) => b.predictedRating - a.predictedRating ||
        idKey(a.itemId, "itemId").localeCompare(idKey(b.itemId, "itemId")))
      .slice(0, limit);
  }

  stats() {
    return {
      fitted: this.fitted,
      users: this.users.size,
      items: this.items.size,
      ratings: [...this.users.values()].reduce((sum, user) => sum + user.ratings.size, 0),
      method: "user-based-centered-cosine"
    };
  }
}

export default CollaborativeFilteringRecommender;
