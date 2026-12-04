import { ID_PATTERN, isRecord, normalizeStringArray } from "./utils.js";

function normalizeProvider(provider, index) {
  if (!isRecord(provider)) throw new TypeError("providers[" + index + "] must be an object");
  if (typeof provider.id !== "string" || !ID_PATTERN.test(provider.id)) {
    throw new TypeError("providers[" + index + "].id must be a kebab-case identifier");
  }
  const operations = normalizeStringArray(provider.operations, "provider " + provider.id + ".operations", {required: true});
  const capabilities = normalizeStringArray(provider.capabilities, "provider " + provider.id + ".capabilities");
  const models = normalizeStringArray(provider.models, "provider " + provider.id + ".models");
  const priority = provider.priority ?? 0;
  const enabled = provider.enabled ?? true;
  if (!Number.isSafeInteger(priority)) throw new TypeError("provider " + provider.id + ".priority must be a safe integer");
  if (typeof enabled !== "boolean") throw new TypeError("provider " + provider.id + ".enabled must be boolean");
  if (typeof provider.invoke !== "function") throw new TypeError("provider " + provider.id + ".invoke must be a function");
  return Object.freeze({
    id: provider.id,
    operations: Object.freeze(operations),
    capabilities: Object.freeze(capabilities),
    models: Object.freeze(models),
    priority,
    enabled,
    localOnly: provider.localOnly === true,
    transport: typeof provider.transport === "string" ? provider.transport : null,
    healthCheck: typeof provider.healthCheck === "function" ? provider.healthCheck : null,
    invoke: provider.invoke
  });
}

function publicProvider(provider) {
  return {
    id: provider.id,
    operations: [...provider.operations],
    capabilities: [...provider.capabilities],
    models: [...provider.models],
    priority: provider.priority,
    enabled: provider.enabled,
    localOnly: provider.localOnly,
    transport: provider.transport
  };
}

/**
 * Provider-independent adapter selector.
 *
 * It only selects and invokes caller-injected adapters. It does not implement
 * network transport, credentials, model discovery, retries or automatic
 * failover. A failed invocation is surfaced to the caller without replay.
 */
export class ModelProviderRouter {
  #providers = new Map();
  #locked = false;

  constructor({providers = []} = {}) {
    if (!Array.isArray(providers)) throw new TypeError("providers must be an array");
    providers.forEach((provider, index) => {
      const normalized = normalizeProvider(provider, index);
      if (this.#providers.has(normalized.id)) throw new Error("Duplicate provider id: " + normalized.id);
      this.#providers.set(normalized.id, normalized);
    });
  }

  get isLocked() {
    return this.#locked;
  }

  lockToSingleNativeOM0() {
    const registered = [...this.#providers.values()];
    if (registered.length !== 1 ||
        registered[0].id !== "openmind-native-om0" ||
        registered[0].localOnly !== true ||
        registered[0].transport !== "native-stdio" ||
        registered[0].enabled !== true ||
        registered[0].models.length !== 1 ||
        registered[0].models[0] !== "openmind-om0") {
      throw new Error("ModelProviderRouter can only be locked with exactly one enabled native OM-0 provider.");
    }
    this.#locked = true;
    return this;
  }

  register(provider) {
    if (this.#locked) {
      const error = new Error("ModelProviderRouter is locked to the single native OM-0 provider.");
      error.code = "MODEL_PROVIDER_ROUTER_LOCKED";
      throw error;
    }
    const normalized = normalizeProvider(provider, this.#providers.size);
    if (this.#providers.has(normalized.id)) throw new Error("Duplicate provider id: " + normalized.id);
    this.#providers.set(normalized.id, normalized);
    return normalized.id;
  }

  unregister(providerId) {
    if (this.#locked) {
      const error = new Error("ModelProviderRouter is locked to the single native OM-0 provider.");
      error.code = "MODEL_PROVIDER_ROUTER_LOCKED";
      throw error;
    }
    return this.#providers.delete(providerId);
  }

  list({enabledOnly = true} = {}) {
    if (typeof enabledOnly !== "boolean") throw new TypeError("enabledOnly must be boolean");
    return [...this.#providers.values()]
      .filter(provider => !enabledOnly || provider.enabled)
      .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))
      .map(publicProvider);
  }

  resolve({
    operation,
    model = null,
    requiredCapabilities = [],
    preferredProvider = null,
    excludedProviders = []
  } = {}) {
    if (typeof operation !== "string" || !operation.trim()) throw new TypeError("operation is required");
    if (model !== null && (typeof model !== "string" || !model.trim())) throw new TypeError("model must be null or a non-empty string");
    const required = normalizeStringArray(requiredCapabilities, "requiredCapabilities");
    const excluded = normalizeStringArray(excludedProviders, "excludedProviders");
    if (preferredProvider !== null && (typeof preferredProvider !== "string" || !preferredProvider.trim())) {
      throw new TypeError("preferredProvider must be null or a non-empty string");
    }

    const candidates = [...this.#providers.values()].filter(provider => {
      if (!provider.enabled || excluded.includes(provider.id)) return false;
      if (!provider.operations.includes(operation.trim())) return false;
      if (model !== null && !provider.models.includes(model.trim())) return false;
      return required.every(capability => provider.capabilities.includes(capability));
    });

    if (preferredProvider !== null) {
      const preferred = candidates.find(provider => provider.id === preferredProvider);
      if (!preferred) {
        return {ok: false, code: "PREFERRED_PROVIDER_UNAVAILABLE", providerId: preferredProvider};
      }
      return {ok: true, provider: publicProvider(preferred), alternatives: candidates.filter(item => item.id !== preferred.id).map(publicProvider)};
    }

    candidates.sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
    if (!candidates.length) return {ok: false, code: "NO_PROVIDER_MATCH"};
    return {
      ok: true,
      provider: publicProvider(candidates[0]),
      alternatives: candidates.slice(1).map(publicProvider)
    };
  }

  async probe(providerId, { signal = null } = {}) {
    if (typeof providerId !== "string" || !providerId.trim()) throw new TypeError("providerId is required");
    const provider = this.#providers.get(providerId);
    if (!provider) return { ok: false, status: "unavailable", code: "PROVIDER_NOT_REGISTERED", providerId };
    if (!provider.enabled) return { ok: false, status: "disabled", code: "PROVIDER_DISABLED", providerId };
    if (typeof provider.healthCheck !== "function") {
      return { ok: false, status: "unverified", code: "PROVIDER_HEALTH_CHECK_UNAVAILABLE", providerId };
    }
    try {
      const result = await provider.healthCheck({ signal });
      if (!isRecord(result) || typeof result.ok !== "boolean" || typeof result.status !== "string") {
        return { ok: false, status: "unverified", code: "INVALID_PROVIDER_HEALTH_RESULT", providerId };
      }
      return { ...result, providerId };
    } catch {
      return { ok: false, status: "unavailable", code: "PROVIDER_HEALTH_CHECK_FAILED", providerId };
    }
  }

  async invoke(request, options = {}) {
    if (!isRecord(request)) throw new TypeError("request must be an object");
    if (!isRecord(options)) throw new TypeError("options must be an object");
    const {signal = null, ...selectionOptions} = options;
    if (signal !== null && (
      typeof signal.aborted !== "boolean" ||
      typeof signal.addEventListener !== "function" ||
      typeof signal.removeEventListener !== "function"
    )) {
      throw new TypeError("signal must be an AbortSignal");
    }
    const selection = this.resolve(selectionOptions);
    if (!selection.ok) return selection;
    const adapter = this.#providers.get(selection.provider.id);
    const result = await adapter.invoke({
      request,
      operation: selectionOptions.operation,
      model: selectionOptions.model ?? null,
      signal
    });
    return {ok: true, providerId: adapter.id, model: selectionOptions.model ?? null, result};
  }
}
