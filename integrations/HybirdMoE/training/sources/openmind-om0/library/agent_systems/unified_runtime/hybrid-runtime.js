import {UnifiedRuntime} from "./index.js";
import {createHybridSolverReviewer} from "../../data_and_model_adapters/model_provider_router/hybrid_solver_reviewer.js";

/**
 * Compose the existing governed UnifiedRuntime with separately injected local
 * Solver and Reviewer modules. All non-model dependencies remain host-injected.
 */
export function createHybridUnifiedRuntime({
  runtimeDependencies,
  solver,
  reviewer = null,
  requireReviewer = false,
  maxInputChars = 100000
} = {}) {
  if (!runtimeDependencies || typeof runtimeDependencies !== "object" || Array.isArray(runtimeDependencies)) {
    throw new TypeError("runtimeDependencies must be an object containing the normal UnifiedRuntime adapters");
  }
  const hybrid = createHybridSolverReviewer({solver, reviewer, requireReviewer, maxInputChars});
  const runtime = new UnifiedRuntime({
    ...runtimeDependencies,
    specialistAI: hybrid,
    contextRanker: hybrid
  });
  return Object.freeze({runtime, hybrid, mode: "local-solver-local-reviewer"});
}

export default createHybridUnifiedRuntime;
