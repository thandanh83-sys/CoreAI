/**
 * The legacy HTTP model gateway is intentionally retired.
 * Text inference is now an in-process OpenMind runtime backed by a private
 * Python/PyTorch stdio worker. No local HTTP model endpoint is started.
 */
throw Object.assign(
  new Error("OpenMind model HTTP gateway is disabled. Use the native local runtime."),
  { code: "MODEL_HTTP_GATEWAY_DISABLED" }
);
