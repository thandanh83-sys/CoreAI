import {Buffer} from "node:buffer";

function validateBaseURL(baseURL) {
  if (typeof baseURL !== "string" || !baseURL.trim()) throw new TypeError("baseURL is required");
  const parsed = new URL(baseURL);
  const loopback = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new TypeError("baseURL must be an http(s) URL without credentials, query or fragment");
  }
  if (parsed.protocol === "http:" && !loopback.has(parsed.hostname)) {
    throw new TypeError("non-loopback media endpoints must use HTTPS");
  }
  return parsed.toString().replace(/\/+$/, "");
}

function createAbort(signal, timeoutMs) {
  const controller = new AbortController();
  let timeout = setTimeout(() => controller.abort(), timeoutMs);
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener("abort", abort, {once: true});
  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abort);
    }
  };
}

async function readError(response) {
  try {
    const payload = await response.json();
    return typeof payload?.error?.code === "string" ? payload.error.code : "MEDIA_PROVIDER_HTTP_ERROR";
  } catch {
    return "MEDIA_PROVIDER_HTTP_ERROR";
  }
}

/**
 * Builds explicit OpenAI-compatible image, audio transcription/synthesis and
 * text-document adapters. Asset resolution and storage remain host-owned.
 */
export function createOpenAICompatibleMediaAdapters({
  baseURL,
  apiKey = null,
  fetchImpl = globalThis.fetch,
  visionModel = "gpt-4o-mini",
  transcriptionModel = "whisper-1",
  speechModel = "gpt-4o-mini-tts",
  speechVoice = "alloy",
  timeoutMs = 60000,
  maxAssetBytes = 20 * 1024 * 1024,
  maxOutputBytes = 256 * 1024
} = {}) {
  const root = validateBaseURL(baseURL);
  if (apiKey !== null && (typeof apiKey !== "string" || !apiKey.trim())) throw new TypeError("apiKey must be null or non-empty");
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");
  for (const [name, value] of [["visionModel", visionModel], ["transcriptionModel", transcriptionModel], ["speechModel", speechModel], ["speechVoice", speechVoice]]) {
    if (typeof value !== "string" || !value.trim() || value.length > 128) throw new TypeError(name + " must be a non-empty string");
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 600000) throw new RangeError("timeoutMs is invalid");
  if (!Number.isSafeInteger(maxAssetBytes) || maxAssetBytes < 1 || !Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 1) {
    throw new RangeError("media byte limits must be positive safe integers");
  }
  const authHeaders = apiKey ? {authorization: "Bearer " + apiKey} : {};

  const image = async ({content, contentType, signal}) => {
    const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content);
    if (!bytes.length || bytes.length > maxAssetBytes) throw new Error("image asset size is invalid");
    if (typeof contentType !== "string" || !/^image\/(png|jpeg|webp|gif)$/i.test(contentType)) throw new Error("unsupported image content type");
    const operation = createAbort(signal, timeoutMs);
    try {
      const response = await fetchImpl(root + "/chat/completions", {
        method: "POST",
        headers: {"content-type": "application/json", ...authHeaders},
        redirect: "error",
        signal: operation.signal,
        body: JSON.stringify({
          model: visionModel,
          messages: [{role: "user", content: [
            {type: "text", text: "Describe the visible content accurately. Distinguish observation from uncertainty. Do not infer identity or sensitive traits."},
            {type: "image_url", image_url: {url: "data:" + contentType + ";base64," + bytes.toString("base64")}}
          ]}],
          stream: false
        })
      });
      if (!response.ok) throw Object.assign(new Error("vision provider rejected request"), {code: await readError(response)});
      const payload = await response.json();
      const text = payload?.choices?.[0]?.message?.content;
      if (typeof text !== "string" || !text.trim() || Buffer.byteLength(text, "utf8") > maxOutputBytes) {
        throw Object.assign(new Error("vision provider returned invalid output"), {code: "MEDIA_PROVIDER_INVALID_OUTPUT"});
      }
      return {text: text.trim()};
    } finally { operation.cleanup(); }
  };

  const transcribe = async ({content, contentType, fileName, signal}) => {
    const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content);
    if (!bytes.length || bytes.length > maxAssetBytes) throw new Error("audio asset size is invalid");
    if (typeof contentType !== "string" || !/^audio\//i.test(contentType)) throw new Error("unsupported audio content type");
    const safeName = (typeof fileName === "string" ? fileName : "audio.bin").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100) || "audio.bin";
    const form = new FormData();
    form.set("model", transcriptionModel);
    form.set("file", new Blob([bytes], {type: contentType}), safeName);
    const operation = createAbort(signal, timeoutMs);
    try {
      const response = await fetchImpl(root + "/audio/transcriptions", {
        method: "POST", headers: authHeaders, body: form, redirect: "error", signal: operation.signal
      });
      if (!response.ok) throw Object.assign(new Error("transcription provider rejected request"), {code: await readError(response)});
      const payload = await response.json();
      if (typeof payload?.text !== "string" || !payload.text.trim() || Buffer.byteLength(payload.text, "utf8") > maxOutputBytes) {
        throw Object.assign(new Error("transcription provider returned invalid output"), {code: "MEDIA_PROVIDER_INVALID_OUTPUT"});
      }
      return {text: payload.text.trim()};
    } finally { operation.cleanup(); }
  };

  const synthesize = async ({text, signal}) => {
    const operation = createAbort(signal, timeoutMs);
    try {
      const response = await fetchImpl(root + "/audio/speech", {
        method: "POST",
        headers: {"content-type": "application/json", ...authHeaders},
        body: JSON.stringify({model: speechModel, voice: speechVoice, input: text, response_format: "mp3"}),
        redirect: "error",
        signal: operation.signal
      });
      if (!response.ok) throw Object.assign(new Error("speech provider rejected request"), {code: await readError(response)});
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!bytes.length || bytes.length > maxAssetBytes) throw Object.assign(new Error("speech output size is invalid"), {code: "MEDIA_PROVIDER_INVALID_OUTPUT"});
      const returnedType = response.headers.get("content-type") || "audio/mpeg";
      return {content: bytes, contentType: returnedType.toLowerCase().startsWith("audio/") ? returnedType : "audio/mpeg"};
    } finally { operation.cleanup(); }
  };

  const extractTextDocument = async ({content, contentType}) => {
    if (!["text/plain", "text/markdown", "text/csv", "application/json"].includes(String(contentType || "").toLowerCase())) {
      throw Object.assign(new Error("only text-based documents are supported by this adapter"), {code: "DOCUMENT_FORMAT_UNSUPPORTED"});
    }
    const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content);
    if (!bytes.length || bytes.length > maxAssetBytes) throw new Error("document size is invalid");
    const text = new TextDecoder("utf-8", {fatal: true}).decode(bytes).trim();
    if (!text || Buffer.byteLength(text, "utf8") > maxOutputBytes) throw new Error("document text is empty or too large");
    return {text};
  };

  return Object.freeze({
    image: Object.freeze({id: "openai-compatible-image-description", mediaTypes: ["image"], operation: "describe-image", priority: 100, handler: image}),
    transcription: Object.freeze({id: "openai-compatible-audio-transcription", mediaTypes: ["audio"], operation: "transcribe-audio", priority: 100, handler: transcribe}),
    synthesis: Object.freeze({id: "openai-compatible-audio-synthesis", mediaTypes: ["audio"], operation: "synthesize-audio", priority: 100, handler: synthesize}),
    textDocument: Object.freeze({id: "openmind-text-document-extractor", mediaTypes: ["document"], operation: "extract-document", priority: 100, handler: extractTextDocument})
  });
}

export default createOpenAICompatibleMediaAdapters;
