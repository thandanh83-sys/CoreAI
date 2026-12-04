const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const SOURCES = new Set(["ios", "android", "web", "cli", "automation"]);
const INTENTS = new Set(["generative.reply", "generative.plan", "generative.execute"]);
const MEDIA = new Set(["image", "audio", "video", "pdf", "document", "other"]);

export class IngressSecurityProxy {
  constructor({maxParts = 32, maxTextBytes = 256 * 1024, maxRequestBytes = 1024 * 1024, allowedSources = [...SOURCES], allowedIntents = [...INTENTS], requireTenant = false} = {}) {
    for (const [name, value, max] of [["maxParts", maxParts, 128], ["maxTextBytes", maxTextBytes, 16 * 1024 * 1024], ["maxRequestBytes", maxRequestBytes, 32 * 1024 * 1024]]) {
      if (!Number.isSafeInteger(value) || value < 1 || value > max) throw new RangeError(name + " is outside its safe range");
    }
    if (!Array.isArray(allowedSources) || !allowedSources.length || !allowedSources.every(value => SOURCES.has(value))) throw new TypeError("allowedSources is invalid");
    if (!Array.isArray(allowedIntents) || !allowedIntents.length || !allowedIntents.every(value => INTENTS.has(value))) throw new TypeError("allowedIntents is invalid");
    if (typeof requireTenant !== "boolean") throw new TypeError("requireTenant must be boolean");
    this.maxParts = maxParts;
    this.maxTextBytes = maxTextBytes;
    this.maxRequestBytes = maxRequestBytes;
    this.allowedSources = new Set(allowedSources);
    this.allowedIntents = new Set(allowedIntents);
    this.requireTenant = requireTenant;
  }

  async inspect({envelope, principal, profile, signal = null} = {}) {
    if (!isRecord(envelope) || !isRecord(principal) || !isRecord(profile)) return {allowed: false, code: "INVALID_INGRESS_CONTEXT"};
    if (signal?.aborted) return {allowed: false, code: "REQUEST_CANCELLED"};
    if (!this.allowedSources.has(envelope.source)) return {allowed: false, code: "PLATFORM_SOURCE_DENIED"};
    if (envelope.task?.mode !== "sync") return {allowed: false, code: "ASYNC_DISPATCH_ADAPTER_REQUIRED"};
    if (!this.allowedIntents.has(envelope.task?.intent)) return {allowed: false, code: "TASK_INTENT_DENIED"};
    if (this.requireTenant && !(principal.tenantId || principal.scopeId)) return {allowed: false, code: "TENANT_SCOPE_REQUIRED"};
    const parts = envelope.input?.parts;
    if (!Array.isArray(parts) || !parts.length || parts.length > this.maxParts) return {allowed: false, code: "INPUT_PART_LIMIT_EXCEEDED"};
    let textBytes = 0;
    for (const part of parts) {
      if (!isRecord(part)) return {allowed: false, code: "INVALID_INPUT_PART"};
      if (part.type === "text") {
        if (typeof part.text !== "string") return {allowed: false, code: "INVALID_TEXT_PART"};
        textBytes += Buffer.byteLength(part.text, "utf8");
      } else if (part.type === "asset_ref") {
        if (typeof part.assetId !== "string" || !part.assetId.trim() || !MEDIA.has(part.mediaType)) {
          return {allowed: false, code: "INVALID_MEDIA_REFERENCE"};
        }
        if ("url" in part || "path" in part || "content" in part || "data" in part) {
          return {allowed: false, code: "UNTRUSTED_MEDIA_LOCATOR"};
        }
      } else {
        return {allowed: false, code: "UNSUPPORTED_INPUT_PART"};
      }
    }
    if (textBytes > this.maxTextBytes) return {allowed: false, code: "TEXT_INPUT_TOO_LARGE"};
    let requestBytes;
    try { requestBytes = Buffer.byteLength(JSON.stringify(envelope), "utf8"); }
    catch { return {allowed: false, code: "REQUEST_SERIALIZATION_FAILED"}; }
    if (requestBytes > this.maxRequestBytes) return {allowed: false, code: "REQUEST_TOO_LARGE"};
    return {allowed: true, inspectedBytes: requestBytes, inspectedParts: parts.length};
  }
}

export default IngressSecurityProxy;
