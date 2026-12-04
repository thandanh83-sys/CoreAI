export function assertFeatureMatrix(values, name = "features") {
  if (!Array.isArray(values) || values.length === 0) {
    throw new TypeError(name + " must be a non-empty array of feature rows");
  }
  if (!Array.isArray(values[0]) || values[0].length === 0) {
    throw new TypeError(name + " rows must be non-empty arrays");
  }

  const width = values[0].length;
  return values.map((row, rowIndex) => {
    if (!Array.isArray(row) || row.length !== width) {
      throw new TypeError(name + " must be a rectangular matrix; invalid row " + rowIndex);
    }
    return row.map((value, columnIndex) => {
      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new TypeError(name + "[" + rowIndex + "][" + columnIndex + "] must be finite");
      }
      return value;
    });
  });
}

export function assertLabels(labels, expectedLength, name = "labels") {
  if (!Array.isArray(labels) || labels.length !== expectedLength) {
    throw new TypeError(name + " must be an array matching the number of samples");
  }
  for (const label of labels) {
    if (!(typeof label === "string" && label.length > 0) &&
        !(typeof label === "number" && Number.isFinite(label))) {
      throw new TypeError(name + " values must be non-empty strings or finite numbers");
    }
  }
  return [...labels];
}

export function makeSeededRandom(seed = 42) {
  if (!Number.isInteger(seed)) throw new TypeError("seed must be an integer");
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function squaredDistance(left, right) {
  let total = 0;
  for (let i = 0; i < left.length; i += 1) {
    const delta = left[i] - right[i];
    total += delta * delta;
  }
  return total;
}

export function euclideanDistance(left, right) {
  return Math.sqrt(squaredDistance(left, right));
}

export function stableLabelCounts(labels) {
  const counts = new Map();
  for (const label of labels) counts.set(label, (counts.get(label) || 0) + 1);
  return counts;
}
