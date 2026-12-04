/**
 * Legacy HTTP model adapter intentionally disabled.
 *
 * The canonical OpenMind runtime executes its own OM-0 checkpoint through a
 * private child-process stdio bridge. HTTP-compatible model endpoints are not
 * part of the supported architecture, including loopback servers.
 */
export function createOpenAICompatibleProvider() {
  const error = new Error(
    "HTTP model providers are disabled. Use createNativeOM0Provider with a local OpenMind checkpoint."
  );
  error.code = "HTTP_MODEL_INFERENCE_DISABLED";
  throw error;
}

export default createOpenAICompatibleProvider;
