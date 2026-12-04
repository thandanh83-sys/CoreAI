import { createHash } from "node:crypto";
import { Buffer } from "node:buffer";

const MEDIA_TYPES = new Set(["image", "audio", "video", "pdf", "document", "other"]);
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function byteLength(value) {
  if (Buffer.isBuffer(value) || value instanceof Uint8Array) return value.byteLength;
  if (typeof value === "string") return Buffer.byteLength(value, "utf8");
  return -1;
}

/**
 * Routes opaque asset references to explicitly injected, tenant-aware media
 * processors. This module never downloads URLs, reads arbitrary paths or
 * chooses a model. The host owns asset resolution, storage and authorization.
 */
export class MediaCapabilityRouter {
  constructor({ resolveAsset, storeGeneratedAsset = null, maxAssetBytes = 20 * 1024 * 1024, maxOutputBytes = 128 * 1024 } = {}) {
    if (typeof resolveAsset !== "function") throw new TypeError("host-injected resolveAsset is required");
    if (!Number.isSafeInteger(maxAssetBytes) || maxAssetBytes < 1) throw new RangeError("maxAssetBytes must be positive");
    if (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 1) throw new RangeError("maxOutputBytes must be positive");
    if (storeGeneratedAsset !== null && typeof storeGeneratedAsset !== "function") {
      throw new TypeError("storeGeneratedAsset must be a host-injected function or null");
    }
    this.resolveAsset = resolveAsset;
    this.storeGeneratedAsset = storeGeneratedAsset;
    this.maxAssetBytes = maxAssetBytes;
    this.maxOutputBytes = maxOutputBytes;
    this.adapters = new Map();
  }

  register({ id, mediaTypes, operation = "extract-text", priority = 0, enabled = true, handler } = {}) {
    if (typeof id !== "string" || !ID_PATTERN.test(id)) throw new TypeError("adapter id must be kebab-case");
    if (!Array.isArray(mediaTypes) || !mediaTypes.length ||
        !mediaTypes.every(type => MEDIA_TYPES.has(type)) || new Set(mediaTypes).size !== mediaTypes.length) {
      throw new TypeError("mediaTypes must be a non-empty unique list of supported media types");
    }
    if (!["extract-text", "transcribe-audio", "describe-image", "describe-video", "extract-document", "synthesize-audio"].includes(operation)) {
      throw new TypeError("unsupported media operation");
    }
    if (operation === "synthesize-audio" && (mediaTypes.length !== 1 || mediaTypes[0] !== "audio")) {
      throw new TypeError("synthesize-audio adapters must declare only the audio media type");
    }
    if (!Number.isSafeInteger(priority) || typeof enabled !== "boolean" || typeof handler !== "function") {
      throw new TypeError("adapter requires a safe priority, enabled flag and handler");
    }
    if (this.adapters.has(id)) throw new Error("duplicate media adapter id: " + id);
    this.adapters.set(id, Object.freeze({ id, mediaTypes: [...mediaTypes], operation, priority, enabled, handler }));
    return id;
  }

  unregister(id) {
    return this.adapters.delete(id);
  }

  list() {
    return [...this.adapters.values()]
      .map(({ id, mediaTypes, operation, priority, enabled }) => ({ id, mediaTypes: [...mediaTypes], operation, priority, enabled }))
      .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  }

  async synthesizeAudio({ text, principal, requestId, signal = null } = {}) {
    if (typeof text !== "string" || !text.trim() || Buffer.byteLength(text, "utf8") > this.maxOutputBytes) {
      return { ok: false, status: "rejected", code: "INVALID_AUDIO_SYNTHESIS_TEXT" };
    }
    if (!isRecord(principal) || !["user", "service"].includes(principal.type) ||
        typeof principal.id !== "string" || !principal.id.trim()) {
      return { ok: false, status: "denied", code: "TRUSTED_MEDIA_PRINCIPAL_REQUIRED" };
    }
    if (typeof requestId !== "string" || !requestId.trim()) {
      return { ok: false, status: "rejected", code: "MEDIA_REQUEST_ID_REQUIRED" };
    }
    if (typeof this.storeGeneratedAsset !== "function") {
      return { ok: false, status: "unavailable", code: "MEDIA_ASSET_STORAGE_UNAVAILABLE" };
    }
    if (signal?.aborted) return { ok: false, status: "cancelled", code: "MEDIA_REQUEST_ABORTED" };
    const adapter = [...this.adapters.values()]
      .filter(item => item.enabled && item.mediaTypes.includes("audio") && item.operation === "synthesize-audio")
      .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))[0];
    if (!adapter) return { ok: false, status: "unsupported", code: "AUDIO_SYNTHESIS_ADAPTER_UNAVAILABLE" };

    let generated;
    try {
      generated = await adapter.handler({ text: text.trim(), mediaType: "audio", principal, requestId, signal });
    } catch {
      return { ok: false, status: "failed", code: "AUDIO_SYNTHESIS_FAILED", adapterId: adapter.id };
    }
    const audio = isRecord(generated) ? generated.content : generated;
    const contentType = isRecord(generated) ? generated.contentType : null;
    const size = byteLength(audio);
    if (size < 1 || size > this.maxAssetBytes || typeof contentType !== "string" || !contentType.startsWith("audio/")) {
      return { ok: false, status: "failed", code: "AUDIO_SYNTHESIS_INVALID_OUTPUT", adapterId: adapter.id };
    }
    let stored;
    try {
      stored = await this.storeGeneratedAsset({
        content: audio,
        mediaType: "audio",
        contentType,
        tenantId: principal.tenantId ?? null,
        principal,
        requestId
      });
    } catch {
      return { ok: false, status: "failed", code: "GENERATED_AUDIO_STORAGE_FAILED", adapterId: adapter.id };
    }
    const expectedDigest = createHash("sha256").update(audio).digest("hex");
    if (!isRecord(stored) || typeof stored.assetId !== "string" || !stored.assetId.trim() ||
        typeof stored.sha256 !== "string" || !/^[a-fA-F0-9]{64}$/.test(stored.sha256) ||
        stored.sha256.toLowerCase() !== expectedDigest) {
      return { ok: false, status: "failed", code: "GENERATED_AUDIO_STORAGE_INVALID_REFERENCE" };
    }
    return {
      ok: true,
      status: "completed",
      adapterId: adapter.id,
      asset: { type: "asset_ref", assetId: stored.assetId, mediaType: "audio", sha256: stored.sha256 }
    };
  }

  async processAssetPart({ part, principal, requestId, signal = null } = {}) {
    if (!isRecord(part) || part.type !== "asset_ref" ||
        typeof part.assetId !== "string" || !part.assetId.trim() ||
        !MEDIA_TYPES.has(part.mediaType)) {
      return { ok: false, status: "rejected", code: "INVALID_MEDIA_ASSET_REFERENCE" };
    }
    if (!isRecord(principal) || !["user", "service"].includes(principal.type) ||
        typeof principal.id !== "string" || !principal.id.trim()) {
      return { ok: false, status: "denied", code: "TRUSTED_MEDIA_PRINCIPAL_REQUIRED" };
    }
    if (typeof requestId !== "string" || !requestId.trim()) {
      return { ok: false, status: "rejected", code: "MEDIA_REQUEST_ID_REQUIRED" };
    }
    if (signal?.aborted) return { ok: false, status: "cancelled", code: "MEDIA_REQUEST_ABORTED" };

    const allowedOperations = {
      image: ["describe-image", "extract-text"],
      audio: ["transcribe-audio", "extract-text"],
      video: ["describe-video", "extract-text"],
      pdf: ["extract-document", "extract-text"],
      document: ["extract-document", "extract-text"],
      other: ["extract-text"]
    }[part.mediaType];
    const candidates = [...this.adapters.values()]
      .filter(adapter => adapter.enabled && adapter.mediaTypes.includes(part.mediaType) &&
        allowedOperations.includes(adapter.operation))
      .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
    if (!candidates.length) {
      return { ok: false, status: "unsupported", code: "MEDIA_ADAPTER_UNAVAILABLE", mediaType: part.mediaType };
    }

    let asset;
    try {
      asset = await this.resolveAsset({
        assetId: part.assetId,
        mediaType: part.mediaType,
        tenantId: principal.tenantId ?? null,
        principal,
        requestId,
        signal
      });
    } catch {
      return { ok: false, status: "failed", code: "MEDIA_ASSET_RESOLUTION_FAILED" };
    }
    if (!isRecord(asset) || asset.mediaType !== part.mediaType) {
      return { ok: false, status: "rejected", code: "MEDIA_ASSET_TYPE_MISMATCH" };
    }
    const size = byteLength(asset.content);
    if (size < 0) return { ok: false, status: "rejected", code: "MEDIA_ASSET_CONTENT_INVALID" };
    if (size > this.maxAssetBytes) return { ok: false, status: "rejected", code: "MEDIA_ASSET_TOO_LARGE" };
    if (part.sha256) {
      const digest = createHash("sha256").update(asset.content).digest("hex");
      if (digest.toLowerCase() !== part.sha256.toLowerCase()) {
        return { ok: false, status: "rejected", code: "MEDIA_ASSET_HASH_MISMATCH" };
      }
    }
    if (signal?.aborted) return { ok: false, status: "cancelled", code: "MEDIA_REQUEST_ABORTED" };

    const adapter = candidates[0];
    let output;
    try {
      output = await adapter.handler({
        content: asset.content,
        contentType: typeof asset.contentType === "string" ? asset.contentType : null,
        mediaType: asset.mediaType,
        fileName: typeof part.fileName === "string" ? part.fileName : null,
        principal,
        requestId,
        signal
      });
    } catch {
      return { ok: false, status: "failed", code: "MEDIA_ADAPTER_FAILED", adapterId: adapter.id };
    }
    const text = typeof output === "string" ? output : (isRecord(output) ? output.text : null);
    if (typeof text !== "string" || !text.trim()) {
      return { ok: false, status: "failed", code: "MEDIA_ADAPTER_INVALID_OUTPUT", adapterId: adapter.id };
    }
    if (Buffer.byteLength(text, "utf8") > this.maxOutputBytes) {
      return { ok: false, status: "rejected", code: "MEDIA_OUTPUT_TOO_LARGE", adapterId: adapter.id };
    }
    return {
      ok: true,
      status: "completed",
      adapterId: adapter.id,
      mediaType: part.mediaType,
      text: text.trim()
    };
  }
}

export default MediaCapabilityRouter;
