/**
 * Legacy local HTTP model gateway intentionally retired.
 * Native model inference stays inside OpenMind through the private stdio worker.
 */
export async function createOpenMindModelGateway() {
  const error = new Error("OpenMind model HTTP gateway is disabled. Use the native in-process runtime.");
  error.code = "MODEL_HTTP_GATEWAY_DISABLED";
  throw error;
}

export default createOpenMindModelGateway;
