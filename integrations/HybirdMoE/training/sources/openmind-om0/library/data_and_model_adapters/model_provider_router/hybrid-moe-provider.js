/**
 * Legacy Hybrid MoE HTTP adapter intentionally disabled.
 *
 * Hybrid MoE may be trained locally, but it is not currently an enabled
 * inference backend. It must not start or call a model HTTP server.
 */
export function createHybridMoEProvider() {
  const error = new Error(
    "Hybrid MoE HTTP inference is disabled. The supported runtime is native OM-0 over private stdio."
  );
  error.code = "HYBRID_MOE_HTTP_DISABLED";
  throw error;
}

export default createHybridMoEProvider;
