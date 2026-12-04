/**
 * Retired multi-model runtime composition.
 * OpenMind's canonical runtime is locked to one native local model.
 */
export function createHybridUnifiedRuntime() {
  const error = new Error("Multi-model Solver/Reviewer runtime is disabled. Use the single native OpenMind runtime.");
  error.code = "MULTI_MODEL_ORCHESTRATION_DISABLED";
  throw error;
}

export default createHybridUnifiedRuntime;
