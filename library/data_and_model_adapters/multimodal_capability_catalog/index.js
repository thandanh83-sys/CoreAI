const CAPABILITIES = Object.freeze([
  { id: "vision-understanding", domain: "vision", inputs: ["image"], outputs: ["description", "visual_qa"], providers: ["deepseek-vl2", "qwen-vl", "llava"], status: "adapter_required" },
  { id: "document-ocr", domain: "document", inputs: ["image", "pdf", "document"], outputs: ["text", "layout", "tables", "math"], providers: ["deepseek-ocr", "paddleocr", "transformers-ocr"], status: "adapter_required" },
  { id: "image-generation", domain: "image_generation", inputs: ["text"], outputs: ["image"], providers: ["janus-pro", "diffusers"], status: "adapter_required" },
  { id: "code-intelligence", domain: "code", inputs: ["text", "repository"], outputs: ["code", "patch", "tests"], providers: ["openmind-native-om0", "deepseek-coder"], status: "adapter_required" },
  { id: "formal-mathematics", domain: "formal_math", inputs: ["text", "lean"], outputs: ["lean_proof", "verification"], providers: ["deepseek-prover", "lean4"], status: "adapter_required" },
  { id: "semantic-retrieval", domain: "retrieval", inputs: ["text", "image"], outputs: ["embedding", "ranked_results"], providers: ["sentence-transformers", "bge", "voyage-compatible"], status: "adapter_required" },
  { id: "speech-recognition", domain: "speech", inputs: ["audio"], outputs: ["transcript"], providers: ["whisper", "transformers-asr"], status: "adapter_required" },
  { id: "speech-synthesis", domain: "speech", inputs: ["text"], outputs: ["audio"], providers: ["piper", "transformers-tts"], status: "adapter_required" },
  { id: "video-understanding", domain: "video", inputs: ["video"], outputs: ["transcript", "events", "summary"], providers: ["video-frame-sampler", "omni-model"], status: "adapter_required" },
  { id: "computer-use", domain: "computer_use", inputs: ["screenshot", "task"], outputs: ["proposed_actions"], providers: ["vision-agent", "mcp"], status: "approval_required" }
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
      if (!this.get(capabilityId)) throw new Error("unknown capability: " + capabilityId);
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
