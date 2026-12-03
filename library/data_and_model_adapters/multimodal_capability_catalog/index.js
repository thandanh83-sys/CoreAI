const CAPABILITIES = Object.freeze([
  { id: "vision-understanding", domain: "vision", inputs: ["image"], outputs: ["description", "visual_qa"], providers: [], status: "frozen" },
  { id: "document-ocr", domain: "document", inputs: ["image", "pdf", "document"], outputs: ["text", "layout", "tables", "math"], providers: [], status: "frozen" },
  { id: "image-generation", domain: "image_generation", inputs: ["text"], outputs: ["image"], providers: [], status: "frozen" },
  { id: "code-intelligence", domain: "code", inputs: ["text", "repository"], outputs: ["code", "patch", "tests"], providers: ["openmind-native-om0"], status: "adapter_required" },
  { id: "formal-mathematics", domain: "formal_math", inputs: ["text", "lean"], outputs: ["lean_proof", "verification"], providers: ["lean4"], status: "adapter_required" },
  { id: "semantic-retrieval", domain: "retrieval", inputs: ["text", "image"], outputs: ["embedding", "ranked_results"], providers: [], status: "frozen" },
  { id: "speech-recognition", domain: "speech", inputs: ["audio"], outputs: ["transcript"], providers: [], status: "frozen" },
  { id: "speech-synthesis", domain: "speech", inputs: ["text"], outputs: ["audio"], providers: [], status: "frozen" },
  { id: "video-understanding", domain: "video", inputs: ["video"], outputs: ["transcript", "events", "summary"], providers: [], status: "frozen" },
  { id: "computer-use", domain: "computer_use", inputs: ["screenshot", "task"], outputs: ["proposed_actions"], providers: [], status: "frozen" }
]);

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

export class MultimodalCapabilityCatalog {
  constructor({ capabilities = CAPABILITIES, providers = [] } = {}) {
    if (!Array.isArray(capabilities) || !Array.isArray(providers)) throw new TypeError("capabilities and providers must be arrays");
    const ids = new Set();
    for (const item of capabilities) {
      if (!isRecord(item) || typeof item.id !== "string" || ids.has(item.id) ||
          !Array.isArray(item.inputs) || !Array.isArray(item.outputs) || !Array.isArray(item.providers)) {
        throw new TypeError("invalid or duplicate capability descriptor");
      }
      ids.add(item.id);
    }
    this.capabilities = capabilities.map(item => Object.freeze({ ...item, inputs: [...item.inputs], outputs: [...item.outputs], providers: [...item.providers] }));
    this.providers = new Map();
    for (const provider of providers) this.registerProvider(provider);
  }

  list({ domain, status } = {}) {
    return this.capabilities.filter(item =>
      (domain === undefined || item.domain === domain) &&
      (status === undefined || item.status === status)
    ).map(item => ({ ...item, inputs: [...item.inputs], outputs: [...item.outputs], providers: [...item.providers] }));
  }

  get(id) {
    const item = this.capabilities.find(candidate => candidate.id === id);
    return item ? { ...item, inputs: [...item.inputs], outputs: [...item.outputs], providers: [...item.providers] } : null;
  }

  registerProvider({ id, capabilities = [], invoke }) {
    if (typeof id !== "string" || !id.trim() || !Array.isArray(capabilities) || typeof invoke !== "function") {
      throw new TypeError("provider requires id, capability IDs and invoke function");
    }
    if (this.providers.has(id)) throw new Error("provider already registered: " + id);
    for (const capabilityId of capabilities) {
      const capability = this.get(capabilityId);
      if (!capability) throw new Error("unknown capability: " + capabilityId);
      if (capability.status === "frozen") throw new Error("capability is frozen: " + capabilityId);
    }
    this.providers.set(id, Object.freeze({ id, capabilities: [...capabilities], invoke }));
    return { id, capabilities: [...capabilities] };
  }

  availableProviders(capabilityId) {
    if (!this.get(capabilityId)) return [];
    return [...this.providers.values()]
      .filter(provider => provider.capabilities.includes(capabilityId))
      .map(provider => provider.id);
  }

  async invoke({ capabilityId, providerId, input, context = {} } = {}) {
    const capability = this.get(capabilityId);
    if (!capability) return { ok: false, status: "rejected", code: "UNKNOWN_CAPABILITY" };
    if (capability.status === "frozen") {
      return { ok: false, status: "unsupported", code: "CAPABILITY_FROZEN", capabilityId };
    }
    const provider = this.providers.get(providerId);
    if (!provider || !provider.capabilities.includes(capabilityId)) {
      return { ok: false, status: "unsupported", code: "CAPABILITY_PROVIDER_UNAVAILABLE", capabilityId, providerId: providerId || null };
    }
    if (capability.status === "approval_required" && context.approved !== true) {
      return { ok: false, status: "denied", code: "HUMAN_APPROVAL_REQUIRED", capabilityId };
    }
    try {
      const output = await provider.invoke({ capability, input, context });
      return { ok: true, status: "completed", capabilityId, providerId, output };
    } catch {
      return { ok: false, status: "failed", code: "CAPABILITY_PROVIDER_FAILED", capabilityId, providerId };
    }
  }
}

export const defaultMultimodalCapabilities = CAPABILITIES;
