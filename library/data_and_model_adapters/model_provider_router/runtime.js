import path from "node:path";
import { fileURLToPath } from "node:url";
import { createNativeOM0Provider } from "./native-om0-provider.js";

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = path.resolve(MODULE_DIR, "../../..");
const DEFAULT_CHECKPOINT = path.join(REPOSITORY_ROOT, "artifacts", "openmind-om0.pt");

function nonEmpty(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function resolveOpenMindRuntimeConfig(env = process.env) {
  const forbidden = [
    ["OPENMIND_API_KEY", env.OPENMIND_API_KEY],
    ["OPENMIND_MODEL_SERVER_TOKEN", env.OPENMIND_MODEL_SERVER_TOKEN],
    ["OPENMIND_BASE_URL", env.OPENMIND_BASE_URL],
    ["OPENMIND_HYBRID_MOE_BASE_URL", env.OPENMIND_HYBRID_MOE_BASE_URL]
  ];
  const configured = forbidden.filter(([, value]) => nonEmpty(value)).map(([name]) => name);
  if (configured.length) {
    throw new Error("External or HTTP model configuration is disabled. Remove: " + configured.join(", "));
  }
  if (env.OPENMIND_HYBRID_MOE === "true") {
    throw new Error("Hybrid MoE HTTP inference is disabled. The active inference engine is native OM-0.");
  }
  const model = nonEmpty(env.OPENMIND_MODEL) ? env.OPENMIND_MODEL.trim() : "openmind-om0";
  if (model !== "openmind-om0") {
    throw new Error("Only the locally installed OpenMind OM-0 model is supported by the native runtime.");
  }
  const checkpointPath = path.resolve(
    nonEmpty(env.OPENMIND_CHECKPOINT_PATH) ? env.OPENMIND_CHECKPOINT_PATH.trim() : DEFAULT_CHECKPOINT
  );
  const pythonExecutable = nonEmpty(env.OPENMIND_PYTHON) ? env.OPENMIND_PYTHON.trim() : "python";
  const device = nonEmpty(env.OPENMIND_DEVICE) ? env.OPENMIND_DEVICE.trim() : "auto";
  if (!["auto", "cpu", "cuda", "mps"].includes(device)) {
    throw new Error("OPENMIND_DEVICE must be auto, cpu, cuda or mps.");
  }
  const timeoutMs = Number(env.OPENMIND_TIMEOUT_MS || 120000);
  const maxTokens = Number(env.OPENMIND_MAX_TOKENS || 2048);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 600000) {
    throw new RangeError("OPENMIND_TIMEOUT_MS must be between 1000 and 600000.");
  }
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 4096) {
    throw new RangeError("OPENMIND_MAX_TOKENS must be between 1 and 4096.");
  }
  return Object.freeze({
    model, checkpointPath, pythonExecutable, device, timeoutMs, maxTokens,
    backend: "openmind-native-stdio", networkAccess: false
  });
}

export async function createOpenMindRuntime(options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("options must be an object");
  }
  const {
    model, checkpointPath, pythonExecutable, device, timeoutMs, maxTokens,
    registry = null, core = null, nativeProviderOptions = {}, env = process.env,
    baseURL, apiKey, fetchImpl, hybridMoE
  } = options;

  if (baseURL !== undefined && baseURL !== null && String(baseURL).trim()) {
    throw new Error("baseURL is disabled; OpenMind inference uses a private native stdio bridge.");
  }
  if (apiKey !== undefined && apiKey !== null && String(apiKey).trim()) {
    throw new Error("API credentials are not accepted by OpenMind native inference.");
  }
  if (fetchImpl !== undefined) throw new Error("Injected HTTP fetch transports are disabled for model inference.");
  if (hybridMoE === true) throw new Error("Hybrid MoE HTTP inference is disabled.");
  if (!nativeProviderOptions || typeof nativeProviderOptions !== "object" || Array.isArray(nativeProviderOptions)) {
    throw new TypeError("nativeProviderOptions must be an object");
  }

  const defaults = resolveOpenMindRuntimeConfig(env);
  const selectedModel = model || defaults.model;
  if (selectedModel !== "openmind-om0") throw new Error("Only openmind-om0 is enabled in the native inference runtime.");
  const config = {
    ...defaults,
    model: selectedModel,
    checkpointPath: path.resolve(checkpointPath || defaults.checkpointPath),
    pythonExecutable: pythonExecutable || defaults.pythonExecutable,
    device: device || defaults.device,
    timeoutMs: timeoutMs ?? defaults.timeoutMs,
    maxTokens: maxTokens ?? defaults.maxTokens
  };
  const provider = createNativeOM0Provider({
    ...config, ...nativeProviderOptions,
    model: selectedModel,
    checkpointPath: path.resolve(nativeProviderOptions.checkpointPath || config.checkpointPath),
    pythonExecutable: nativeProviderOptions.pythonExecutable || config.pythonExecutable,
    device: nativeProviderOptions.device || config.device,
    timeoutMs: nativeProviderOptions.timeoutMs ?? config.timeoutMs,
    maxTokens: nativeProviderOptions.maxTokens ?? config.maxTokens
  });

  const [{ createOpenMindMasterNetwork, AgentRegistry }, { openMindCore }] = await Promise.all([
    import("../../agent_systems/registry.js"),
    import("../../core_systems/component_registry.js")
  ]);
  const selectedCore = core || openMindCore;
  const selectedRegistry = registry || AgentRegistry;
  const master = await createOpenMindMasterNetwork({
    registry: selectedRegistry, core: selectedCore, model: selectedModel, providers: [provider]
  });

  return {
    master, core: selectedCore, registry: selectedRegistry, provider,
    conversation: selectedCore.getService("generativeConversation"),
    generativeAI: selectedCore.getService("generativeAI"),
    config: Object.freeze({
      model: config.model, checkpointPath: config.checkpointPath,
      pythonExecutable: config.pythonExecutable, device: config.device,
      timeoutMs: config.timeoutMs, maxTokens: config.maxTokens,
      backend: "openmind-native-stdio", networkAccess: false
    }),
    close: () => provider.close()
  };
}
