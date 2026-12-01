const SOURCES = new Set(["ios", "android", "web", "cli", "automation"]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Binds each client source to a host-owned authentication function before
 * entering OpenMindGenerativeRuntime. The request envelope never establishes
 * its own identity; only the trusted host authenticator supplies a principal.
 */
export class PlatformAdapterRegistry {
  constructor({ runtime } = {}) {
    if (!runtime || typeof runtime.handlePlatformRequest !== "function") {
      throw new TypeError("runtime.handlePlatformRequest() is required");
    }
    this.runtime = runtime;
    this.adapters = new Map();
  }

  register({ source, authenticate } = {}) {
    if (!SOURCES.has(source)) throw new TypeError("source must be a supported OpenMind platform source");
    if (typeof authenticate !== "function") throw new TypeError("host-injected authenticate() is required");
    if (this.adapters.has(source)) throw new Error("platform source is already registered: " + source);
    this.adapters.set(source, Object.freeze({ source, authenticate }));
    return source;
  }

  unregister(source) {
    return this.adapters.delete(source);
  }

  list() {
    return [...this.adapters.keys()].sort();
  }

  async handle(envelope, { requestContext = null, signal = null, planApproval = null } = {}) {
    if (!isRecord(envelope) || !SOURCES.has(envelope.source)) {
      return { ok: false, status: "rejected", code: "INVALID_PLATFORM_ENVELOPE" };
    }
    const adapter = this.adapters.get(envelope.source);
    if (!adapter) return { ok: false, status: "unsupported", code: "PLATFORM_ADAPTER_NOT_REGISTERED" };
    if (signal?.aborted) return { ok: false, status: "cancelled", code: "PLATFORM_REQUEST_ABORTED" };

    let principal;
    try {
      principal = await adapter.authenticate({ requestContext, envelope, signal });
    } catch {
      return { ok: false, status: "denied", code: "PLATFORM_AUTHENTICATION_FAILED" };
    }
    if (!isRecord(principal) || !["user", "service"].includes(principal.type) ||
        typeof principal.id !== "string" || !principal.id.trim()) {
      return { ok: false, status: "denied", code: "TRUSTED_PLATFORM_PRINCIPAL_REQUIRED" };
    }
    return this.runtime.handlePlatformRequest(envelope, { principal, signal, planApproval });
  }
}

export default PlatformAdapterRegistry;
