const SOURCES = new Set(["ios", "android", "web", "cli", "automation"]);
const INTENTS = new Set(["generative.reply", "generative.plan", "generative.execute"]);
const MEDIA = new Set(["image", "audio", "video", "pdf", "document", "other"]);
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

export class PlatformProfiler {
  constructor({supportedSources = [...SOURCES], supportedIntents = [...INTENTS], maxParts = 32, maxTextBytes = 256 * 1024} = {}) {
    if (!Array.isArray(supportedSources) || !supportedSources.length || !supportedSources.every(value => SOURCES.has(value))) {
      throw new TypeError("supportedSources must be a non-empty list of known platform sources");
    }
    if (!Array.isArray(supportedIntents) || !supportedIntents.length || !supportedIntents.every(value => INTENTS.has(value))) {
      throw new TypeError("supportedIntents must be a non-empty list of supported task intents");
    }
    if (!Number.isInteger(maxParts) || maxParts < 1 || maxParts > 128) throw new RangeError("maxParts must be between 1 and 128");
    if (!Number.isSafeInteger(maxTextBytes) || maxTextBytes < 1) throw new RangeError("maxTextBytes must be positive");
    this.supportedSources = new Set(supportedSources);
    this.supportedIntents = new Set(supportedIntents);
    this.maxParts = maxParts;
    this.maxTextBytes = maxTextBytes;
  }

  async profile({envelope, principal, signal = null} = {}) {
    if (!isRecord(envelope) || !isRecord(principal)) throw new TypeError("envelope and trusted principal are required");
    if (signal?.aborted) return {ok: false, code: "REQUEST_CANCELLED"};
    const parts = Array.isArray(envelope.input?.parts) ? envelope.input.parts : [];
    const textBytes = parts.reduce((sum, part) => sum + (part?.type === "text" && typeof part.text === "string" ? Buffer.byteLength(part.text, "utf8") : 0), 0);
    const mediaTypes = [...new Set(parts.filter(part => part?.type === "asset_ref").map(part => part.mediaType))];
    return {
      ok: true,
      platform: this.supportedSources.has(envelope.source) ? envelope.source : "unsupported",
      intent: this.supportedIntents.has(envelope.task?.intent) ? envelope.task.intent : "unsupported",
      principalType: principal.type,
      tenantScoped: typeof (principal.tenantId ?? principal.scopeId) === "string",
      input: {partCount: parts.length, textBytes, mediaTypes},
      limits: {maxParts: this.maxParts, maxTextBytes: this.maxTextBytes},
      capabilities: {textGeneration: true, planning: true, execution: envelope.task?.intent === "generative.execute", multimodal: mediaTypes.length > 0}
    };
  }
}

export default PlatformProfiler;
