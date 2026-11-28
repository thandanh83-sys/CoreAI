const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const finite = value => typeof value === "number" && Number.isFinite(value);

function normalizeMetric(state, entry, index) {
  const metric = typeof entry === "string" ? { key: entry } : entry;
  if (!isRecord(metric) || typeof metric.key !== "string" || !metric.key.trim()) {
    throw new TypeError("Each metric must be a key string or an object with a non-empty key");
  }
  const { key } = metric;
  const value = state[key];
  const min = metric.min === undefined ? 0 : metric.min;
  const max = metric.max === undefined ? 100 : metric.max;
  const weight = metric.weight === undefined ? 1 : metric.weight;
  const direction = metric.direction ?? "higher";

  if (!finite(value)) throw new TypeError("State metric must be a finite number: " + key);
  if (!finite(min) || !finite(max) || max <= min) throw new RangeError("Metric range must have finite min < max: " + key);
  if (!finite(weight) || weight < 0) throw new RangeError("Metric weight must be finite and non-negative: " + key);
  if (direction !== "higher" && direction !== "lower") throw new TypeError("Metric direction must be 'higher' or 'lower': " + key);

  const ratio = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const normalized = (direction === "higher" ? ratio : 1 - ratio) * 100;
  return { key, value, normalized, weight, index };
}

function normalizeBands(bands) {
  if (!Array.isArray(bands) || bands.length === 0) throw new TypeError("bands must be a non-empty array");
  const result = bands.map((band, index) => {
    if (!isRecord(band) || !finite(band.minScore) || band.minScore < 0 || band.minScore > 100 ||
        typeof band.label !== "string" || !band.label.trim()) {
      throw new TypeError("Each band needs minScore in [0, 100] and a non-empty label");
    }
    return { minScore: band.minScore, label: band.label, index };
  }).sort((a, b) => a.minScore - b.minScore || a.index - b.index);

  for (let index = 1; index < result.length; index += 1) {
    if (result[index].minScore === result[index - 1].minScore) {
      throw new RangeError("Band minScore values must be unique");
    }
  }
  return result;
}

export function assessState(state, config = {}) {
  if (!isRecord(state)) throw new TypeError("state must be an object");
  if (!isRecord(config)) throw new TypeError("config must be an object");
  if (!Array.isArray(config.metrics) || config.metrics.length === 0) {
    throw new TypeError("config.metrics must be a non-empty array");
  }

  const metrics = config.metrics.map((entry, index) => normalizeMetric(state, entry, index));
  const totalWeight = metrics.reduce((sum, metric) => sum + metric.weight, 0);
  if (totalWeight <= 0) throw new RangeError("At least one metric must have a positive weight");

  const score = metrics.reduce((sum, metric) => sum + metric.normalized * metric.weight, 0) / totalWeight;
  const bands = normalizeBands(config.bands);
  let selectedBand = null;
  for (const band of bands) {
    if (score >= band.minScore) selectedBand = band;
    else break;
  }

  return {
    score,
    label: selectedBand?.label ?? (config.defaultLabel ?? "unclassified"),
    band: selectedBand ? { minScore: selectedBand.minScore, label: selectedBand.label } : null,
    metrics: metrics.map(({ index, ...metric }) => metric)
  };
}

export const StateAssessmentEngine = Object.freeze({ assess: assessState });
export default StateAssessmentEngine;
