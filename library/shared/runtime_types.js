/**
 * Shared runtime type guards used by provider-independent CoreAI components.
 * Keep the predicates behavior-compatible with existing component contracts.
 */
export const isRecord = value =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export const isFiniteNumber = value =>
  typeof value === "number" && Number.isFinite(value);
