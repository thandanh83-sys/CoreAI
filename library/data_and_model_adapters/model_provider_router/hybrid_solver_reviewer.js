/**
 * Retired multi-model orchestration boundary.
 *
 * OpenMind has one canonical native generative model. Remote providers,
 * separate reviewer models and injected secondary model instances are disabled.
 */
export function createAnthropicMessagesProvider() {
  const error = new Error("External AI providers are disabled. OpenMind uses only its native local model.");
  error.code = "EXTERNAL_AI_PROVIDER_DISABLED";
  throw error;
}

export function createHybridSolverReviewer() {
  const error = new Error("Separate Solver/Reviewer models are disabled. OpenMind uses one native model only.");
  error.code = "MULTI_MODEL_ORCHESTRATION_DISABLED";
  throw error;
}

export default createHybridSolverReviewer;
