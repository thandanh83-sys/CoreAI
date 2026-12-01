import os from "node:os";

const SOURCES = new Set(["ios", "android", "web", "cli", "automation"]);
const INTENTS = new Set(["generative.reply", "generative.plan", "generative.execute"]);
const MEDIA = new Set(["image", "audio", "video", "pdf", "document", "other"]);
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function defaultRuntimeFacts() {
  const cpus = typeof os.availableParallelism === "function" ? os.availableParallelism() : os.cpus().length;
  return {
    hostPlatform: os.platform(),
    architecture: os.arch(),
    nodeVersion: process.version,
    logicalCpuCount: cpus,
    totalMemoryBytes: os.totalmem(),
    availableMemoryBytes: os.freemem(),
    processUptimeSeconds: process.uptime()
  };
}

function validateRuntimeFacts(facts) {
  if (!isRecord(facts) ||
      typeof facts.hostPlatform !== "string" || !/^[a-z0-9_-]{1,32}$/i.test(facts.hostPlatform) ||
      typeof facts.architecture !== "string" || !/^[a-z0-9_-]{1,32}$/i.test(facts.architecture) ||
      typeof facts.nodeVersion !== "string" || !/^v?\d+\.\d+\.\d+/.test(facts.nodeVersion) ||
      !Number.isSafeInteger(facts.logicalCpuCount) || facts.logicalCpuCount < 1 || facts.logicalCpuCount > 4096 ||
      !Number.isSafeInteger(facts.totalMemoryBytes) || facts.totalMemoryBytes < 1 ||
      !Number.isSafeInteger(facts.availableMemoryBytes) || facts.availableMemoryBytes < 0 ||
      facts.availableMemoryBytes > facts.totalMemoryBytes ||
      typeof facts.processUptimeSeconds !== "number" || !Number.isFinite(facts.processUptimeSeconds) || facts.processUptimeSeconds < 0) {
    throw new TypeError("runtime facts are invalid");
  }
  return facts;
}

/**
 * Profiles trusted host runtime facts and bounded request metadata.
 * Client-supplied hardware, OS, resource or network claims are never read.
 * Resource capacity is advisory; execution concurrency is enforced elsewhere.
 */
export class PlatformProfiler {
  constructor({
    supportedSources = [...SOURCES],
    supportedIntents = [...INTENTS],
    maxParts = 32,
    maxTextBytes = 256 * 1024,
    maxRequestBytes = 1024 * 1024,
    factsProvider = defaultRuntimeFacts,
    clock = () => new Date()
  } = {}) {
    if (!Array.isArray(supportedSources) || !supportedSources.length || !supportedSources.every(value => SOURCES.has(value))) {
      throw new TypeError("supportedSources must be a non-empty list of known platform sources");
    }
    if (!Array.isArray(supportedIntents) || !supportedIntents.length || !supportedIntents.every(value => INTENTS.has(value))) {
      throw new TypeError("supportedIntents must be a non-empty list of supported task intents");
    }
    if (!Number.isInteger(maxParts) || maxParts < 1 || maxParts > 128) throw new RangeError("maxParts must be between 1 and 128");
    if (!Number.isSafeInteger(maxTextBytes) || maxTextBytes < 1) throw new RangeError("maxTextBytes must be positive");
    if (!Number.isSafeInteger(maxRequestBytes) || maxRequestBytes < maxTextBytes || maxRequestBytes > 32 * 1024 * 1024) {
      throw new RangeError("maxRequestBytes must be at least maxTextBytes and no more than 32 MiB");
    }
    if (typeof factsProvider !== "function") throw new TypeError("factsProvider must be a function");
    if (typeof clock !== "function") throw new TypeError("clock must be a function");
    this.supportedSources = new Set(supportedSources);
    this.supportedIntents = new Set(supportedIntents);
    this.maxParts = maxParts;
    this.maxTextBytes = maxTextBytes;
    this.maxRequestBytes = maxRequestBytes;
    this.factsProvider = factsProvider;
    this.clock = clock;
  }

  async profile({envelope, principal, signal = null} = {}) {
    if (!isRecord(envelope) || !isRecord(envelope.task) || !isRecord(envelope.input) || !isRecord(principal)) {
      return {ok: false, code: "INVALID_PLATFORM_PROFILE_INPUT"};
    }
    if (signal?.aborted) return {ok: false, code: "REQUEST_CANCELLED"};
    const now = this.clock();
    if (!(now instanceof Date) || !Number.isFinite(now.getTime())) throw new TypeError("clock must return a valid Date");

    const parts = envelope.input.parts;
    if (!Array.isArray(parts) || parts.length < 1 || parts.length > this.maxParts) {
      return {ok: false, code: "PLATFORM_PROFILE_PART_LIMIT_EXCEEDED"};
    }
    let textBytes = 0;
    const mediaTypes = new Set();
    for (const part of parts) {
      if (!isRecord(part)) return {ok: false, code: "PLATFORM_PROFILE_INVALID_INPUT_PART"};
      if (part.type === "text" && typeof part.text === "string") {
        textBytes += Buffer.byteLength(part.text, "utf8");
      } else if (part.type === "asset_ref" && MEDIA.has(part.mediaType) &&
          typeof part.assetId === "string" && part.assetId.trim()) {
        mediaTypes.add(part.mediaType);
      } else {
        return {ok: false, code: "PLATFORM_PROFILE_UNSUPPORTED_INPUT_PART"};
      }
    }
    if (textBytes > this.maxTextBytes) return {ok: false, code: "PLATFORM_PROFILE_TEXT_LIMIT_EXCEEDED"};
    let requestBytes;
    try {
      requestBytes = Buffer.byteLength(JSON.stringify(envelope), "utf8");
    } catch {
      return {ok: false, code: "PLATFORM_PROFILE_SERIALIZATION_FAILED"};
    }
    if (requestBytes > this.maxRequestBytes) return {ok: false, code: "PLATFORM_PROFILE_REQUEST_LIMIT_EXCEEDED"};

    let facts;
    try {
      facts = validateRuntimeFacts(await this.factsProvider());
    } catch {
      return {ok: false, code: "PLATFORM_RUNTIME_FACTS_UNAVAILABLE"};
    }
    const freeRatio = facts.availableMemoryBytes / facts.totalMemoryBytes;
    const memoryPressure = freeRatio < 0.10 ? "high" : freeRatio < 0.25 ? "elevated" : "normal";
    const memoryBoundConcurrency = Math.floor(facts.availableMemoryBytes / (256 * 1024 * 1024));
    const concurrencyHint = clamp(Math.min(facts.logicalCpuCount * 2, memoryBoundConcurrency || 1), 1, 64);
    const source = this.supportedSources.has(envelope.source) ? envelope.source : "unsupported";
    const intent = this.supportedIntents.has(envelope.task.intent) ? envelope.task.intent : "unsupported";

    return {
      ok: true,
      profileVersion: "1.0",
      capturedAt: now.toISOString(),
      request: {
        source,
        intent,
        mode: envelope.task.mode || "unspecified",
        principalType: principal.type,
        tenantScoped: typeof (principal.tenantId ?? principal.scopeId) === "string"
      },
      host: {
        platform: facts.hostPlatform,
        architecture: facts.architecture,
        nodeVersion: facts.nodeVersion,
        logicalCpuCount: facts.logicalCpuCount,
        processUptimeSeconds: Math.floor(facts.processUptimeSeconds)
      },
      resources: {
        totalMemoryBytes: facts.totalMemoryBytes,
        availableMemoryBytes: facts.availableMemoryBytes,
        availableMemoryRatio: Number(freeRatio.toFixed(4)),
        memoryPressure
      },
      input: {
        partCount: parts.length,
        textBytes,
        requestBytes,
        mediaTypes: [...mediaTypes].sort()
      },
      limits: {
        maxParts: this.maxParts,
        maxTextBytes: this.maxTextBytes,
        maxRequestBytes: this.maxRequestBytes
      },
      resourceBudget: {
        advisoryOnly: true,
        suggestedMaxConcurrentModelCalls: concurrencyHint,
        cancellationSupported: true
      },
      capabilities: {
        textGeneration: true,
        planning: true,
        execution: intent === "generative.execute",
        multimodal: mediaTypes.size > 0,
        modalities: [...mediaTypes].sort()
      }
    };
  }
}

export default PlatformProfiler;
