import http from "node:http";
import {randomUUID,createHash} from "node:crypto";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {createOpenMindGenerativeRuntime} from "../../agent_systems/generative_runtime/index.js";

const DEFAULT_MAX_BODY_BYTES = 1024 * 1024;
const DEFAULT_MAX_ASSET_BYTES = 20 * 1024 * 1024;
const DEFAULT_MAX_FEDERATION_BYTES = 256 * 1024;
const safeAssetFileName = value => typeof value === "string"
  ? value.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim().slice(0, 128) || null
  : null;

const UPLOAD_TYPES = Object.freeze({
  image: new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]),
  audio: new Set(["audio/mpeg", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm"]),
  document: new Set(["text/plain", "text/markdown", "text/csv", "application/json"])
});
const DEFAULT_RATE_LIMIT = 60;
const WINDOW_MS = 60_000;

function json(response, status, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "x-frame-options": "DENY",
    "content-security-policy": "default-src 'none'; frame-ancestors 'none'"
  });
  response.end(body);
}

async function readJsonBody(request, maxBytes) {
  const contentType = String(request.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    const error = new Error("JSON content type required");
    error.statusCode = 415;
    throw error;
  }
  const declaredLength = Number(request.headers["content-length"] || 0);
  if (declaredLength > maxBytes) {
    const error = new Error("request body too large");
    error.statusCode = 413;
    throw error;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) {
      const error = new Error("request body too large");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("invalid JSON request");
    error.statusCode = 400;
    throw error;
  }
}


async function readRawBody(request, maxBytes) {
  const declaredLength = Number(request.headers["content-length"] || 0);
  if (declaredLength > maxBytes) {
    const error = new Error("asset body too large");
    error.statusCode = 413;
    throw error;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) {
      const error = new Error("asset body too large");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  if (size < 1) {
    const error = new Error("asset body is empty");
    error.statusCode = 400;
    throw error;
  }
  return Buffer.concat(chunks, size);
}

function validPrincipal(principal) {
  return principal && typeof principal === "object" && !Array.isArray(principal) &&
    ["user", "service"].includes(principal.type) &&
    typeof principal.id === "string" && principal.id.trim().length > 0;
}

/**
 * Hardened HTTP boundary. Authentication, plan approval, storage and provider
 * credentials are host-injected; forwarded headers are never trusted here.
 */
export function createGenerativeApiServer({
  runtime,
  hostAdapter,
  maxBodyBytes = DEFAULT_MAX_BODY_BYTES,
  maxAssetBytes = DEFAULT_MAX_ASSET_BYTES,
  rateLimit = DEFAULT_RATE_LIMIT,
  allowedOrigins = [],
  clock = () => Date.now()
} = {}) {
  if (!runtime || typeof runtime.handle !== "function") throw new TypeError("runtime.handle() is required");
  if (!hostAdapter || typeof hostAdapter.authenticate !== "function") throw new TypeError("hostAdapter.authenticate() is required");
  if (typeof hostAdapter.checkReady !== "function") throw new TypeError("hostAdapter.checkReady() is required");
  if (!Number.isSafeInteger(maxBodyBytes) || maxBodyBytes < 1024 || maxBodyBytes > 16 * 1024 * 1024) {
    throw new RangeError("maxBodyBytes must be between 1024 and 16777216");
  }
  if (!Number.isSafeInteger(maxAssetBytes) || maxAssetBytes < 1024 || maxAssetBytes > 64 * 1024 * 1024) throw new RangeError("maxAssetBytes must be between 1024 and 67108864");
  if (!Number.isSafeInteger(rateLimit) || rateLimit < 1 || rateLimit > 10000) throw new RangeError("rateLimit is invalid");
  if (!Array.isArray(allowedOrigins)) throw new TypeError("allowedOrigins must be an array of exact origins");
  const originSet = new Set(allowedOrigins.map(origin => {
    if (typeof origin !== "string" || !origin.trim()) throw new TypeError("allowedOrigins entries must be non-empty origins");
    const parsed = new URL(origin);
    if (!["http:", "https:"].includes(parsed.protocol) || parsed.origin !== origin || origin === "null") {
      throw new TypeError("allowedOrigins entries must be exact HTTP(S) origins without paths");
    }
    return origin;
  }));
  if (typeof clock !== "function") throw new TypeError("clock must be a function");

  const buckets = new Map();
  const server = http.createServer(async (request, response) => {
    const origin = request.headers.origin;
    if (origin && originSet.has(origin)) {
      response.setHeader("access-control-allow-origin", origin);
      response.setHeader("access-control-allow-credentials", "true");
      response.setHeader("access-control-expose-headers", "content-type,content-length,content-disposition");
      response.setHeader("vary", "Origin");
    }
    if (request.method === "OPTIONS") {
      const preflightUrl = new URL(request.url || "/", "http://localhost");
      const allowedPath = (preflightUrl.pathname === "/v1/requests" && preflightUrl.search === "") ||
        preflightUrl.pathname === "/v1/assets" ||
        /^\/v1\/assets\/[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(preflightUrl.pathname);
      if (!origin || !originSet.has(origin)) return json(response, 403, {ok: false, code: "CORS_ORIGIN_NOT_ALLOWED"});
      if (!allowedPath) return json(response, 404, {ok: false, code: "CORS_PREFLIGHT_ROUTE_NOT_FOUND"});
      response.writeHead(204, {
        "access-control-allow-methods": "GET, POST, OPTIONS",
        "access-control-allow-headers": "content-type, accept, x-file-name",
        "access-control-max-age": "600",
        "cache-control": "no-store",
        "vary": "Origin"
      });
      return response.end();
    }
    if (request.method === "GET" && request.url === "/health/live") {
      return json(response, 200, {ok: true, status: "live"});
    }
    if (request.method === "GET" && request.url === "/health/ready") {
      try {
        const readiness = await hostAdapter.checkReady({runtime});
        return json(response, readiness?.ready === true ? 200 : 503, {
          ok: readiness?.ready === true,
          status: readiness?.ready === true ? "ready" : "not_ready"
        });
      } catch {
        return json(response, 503, {ok: false, status: "not_ready"});
      }
    }
    const routeUrl = new URL(request.url || "/", "http://localhost");
    const isFederationEndpoint = routeUrl.pathname === "/internal/federation/messages";
    if (isFederationEndpoint) {
      if (request.method !== "POST") {
        response.setHeader("allow", "POST");
        return json(response, 405, {ok: false, code: "FEDERATION_METHOD_NOT_ALLOWED"});
      }
      const peerId = String(request.headers["x-openmind-peer"] || "unknown");
      const clientKey = request.socket.remoteAddress || "unknown";
      const now = clock();
      const bucketKey = "federation:" + clientKey + ":" + peerId;
      const bucket = buckets.get(bucketKey);
      if (!bucket || now - bucket.startedAt >= WINDOW_MS) {
        buckets.set(bucketKey, {startedAt: now, count: 1});
      } else {
        bucket.count += 1;
        if (bucket.count > rateLimit) return json(response, 429, {ok: false, code: "FEDERATION_RATE_LIMITED"});
      }
      if (buckets.size > 10000) {
        for (const [key, value] of buckets) {
          if (now - value.startedAt >= WINDOW_MS) buckets.delete(key);
        }
        if (buckets.size > 10000) return json(response, 429, {ok: false, code: "FEDERATION_RATE_LIMITED"});
      }
      const federationHub = runtime.core?.getService?.("federatedHttpTransportHub") ||
        runtime.masterCouncil?.messageBus?.transportHub || null;
      if (!federationHub || typeof federationHub.handleHttpRequest !== "function") {
        return json(response, 503, {ok: false, code: "FEDERATION_TRANSPORT_UNAVAILABLE"});
      }
      const contentType = String(request.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
      if (contentType !== "application/json") {
        return json(response, 415, {ok: false, code: "FEDERATION_JSON_CONTENT_TYPE_REQUIRED"});
      }
      let body;
      try {
        body = await readRawBody(request, DEFAULT_MAX_FEDERATION_BYTES);
      } catch (error) {
        return json(response, error.statusCode || 400, {
          ok: false,
          code: error.statusCode === 413 ? "FEDERATION_PAYLOAD_TOO_LARGE" : "FEDERATION_PAYLOAD_INVALID"
        });
      }
      try {
        const upstream = await federationHub.handleHttpRequest({
          method: request.method,
          headers: {get: name => request.headers[String(name).toLowerCase()] || null},
          text: async () => body.toString("utf8")
        });
        const payload = await upstream.json();
        return json(response, upstream.status, payload);
      } catch {
        return json(response, 400, {ok: false, code: "FEDERATION_REQUEST_REJECTED"});
      }
    }
    const isAssetUpload = request.method === "POST" && routeUrl.pathname === "/v1/assets";
    const isAssetRead = request.method === "GET" && routeUrl.search === "" &&
      /^\/v1\/assets\/[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(routeUrl.pathname);
    const isRequest = request.method === "POST" && routeUrl.pathname === "/v1/requests" && routeUrl.search === "";
    if (!isAssetUpload && !isAssetRead && !isRequest) {
      return json(response, 404, {ok: false, code: "ROUTE_NOT_FOUND"});
    }

    const now = clock();
    const clientKey = request.socket.remoteAddress || "unknown";
    const bucket = buckets.get(clientKey);
    if (!bucket || now - bucket.startedAt >= WINDOW_MS) {
      buckets.set(clientKey, {startedAt: now, count: 1});
    } else {
      bucket.count += 1;
      if (bucket.count > rateLimit) return json(response, 429, {ok: false, code: "RATE_LIMITED"});
    }
    if (buckets.size > 10000) {
      for (const [key, value] of buckets) if (now - value.startedAt >= WINDOW_MS) buckets.delete(key);
    }

    let principal;
    try {
      principal = await hostAdapter.authenticate(request);
    } catch {
      return json(response, 401, {ok: false, code: "AUTHENTICATION_FAILED"});
    }
    if (!validPrincipal(principal)) return json(response, 401, {ok: false, code: "AUTHENTICATION_REQUIRED"});

    if (isAssetRead) {
      if (typeof hostAdapter.getAsset !== "function") {
        return json(response, 503, {ok: false, code: "MEDIA_ASSET_RETRIEVAL_UNAVAILABLE"});
      }
      const assetId = routeUrl.pathname.slice("/v1/assets/".length);
      let stored;
      try {
        stored = await hostAdapter.getAsset({
          assetId,
          principal,
          requestId: randomUUID().toLowerCase()
        });
      } catch {
        return json(response, 404, {ok: false, code: "MEDIA_ASSET_NOT_FOUND"});
      }
      if (!stored || stored.assetId !== assetId || !UPLOAD_TYPES[stored.mediaType] ||
          !UPLOAD_TYPES[stored.mediaType].has(String(stored.contentType || "").toLowerCase()) ||
          typeof stored.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(stored.sha256)) {
        return json(response, 404, {ok: false, code: "MEDIA_ASSET_NOT_FOUND"});
      }
      const content = Buffer.isBuffer(stored.content)
        ? stored.content
        : stored.content instanceof Uint8Array ? Buffer.from(stored.content) : null;
      if (!content || content.length < 1 || content.length > maxAssetBytes) {
        return json(response, 503, {ok: false, code: "MEDIA_ASSET_STORAGE_INVALID"});
      }
      const digest = createHash("sha256").update(content).digest("hex");
      if (digest !== stored.sha256) {
        return json(response, 503, {ok: false, code: "MEDIA_ASSET_INTEGRITY_FAILED"});
      }
      const inline = stored.mediaType === "audio" || stored.mediaType === "image";
      response.writeHead(200, {
        "content-type": stored.contentType,
        "content-length": content.length,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer",
        "content-security-policy": "default-src 'none'; sandbox",
        "content-disposition": inline ? "inline" : "attachment"
      });
      return response.end(content);
    }

    if (isAssetUpload) {
      if (typeof hostAdapter.storeAsset !== "function") {
        return json(response, 503, {ok: false, code: "MEDIA_ASSET_STORAGE_UNAVAILABLE"});
      }
      const mediaType = routeUrl.searchParams.get("mediaType");
      const contentType = String(request.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
      if (!UPLOAD_TYPES[mediaType] || !UPLOAD_TYPES[mediaType].has(contentType)) {
        return json(response, 415, {ok: false, code: "MEDIA_CONTENT_TYPE_UNSUPPORTED"});
      }
      let content;
      try {
        content = await readRawBody(request, maxAssetBytes);
      } catch (error) {
        return json(response, error.statusCode || 400, {
          ok: false,
          code: error.statusCode === 413 ? "MEDIA_ASSET_TOO_LARGE" : "MEDIA_ASSET_INVALID"
        });
      }
      try {
        const stored = await hostAdapter.storeAsset({
          content,
          mediaType,
          contentType,
          fileName: request.headers["x-file-name"] || null,
          principal,
          requestId: randomUUID().toLowerCase()
        });
        if (!stored || typeof stored.assetId !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(stored.assetId) ||
            typeof stored.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(stored.sha256)) {
          return json(response, 503, {ok: false, code: "MEDIA_ASSET_STORAGE_FAILED"});
        }
        const assetFileName = safeAssetFileName(stored.fileName || request.headers["x-file-name"]);
        const asset = {type: "asset_ref", assetId: stored.assetId, mediaType, sha256: stored.sha256,
          ...(assetFileName ? {fileName: assetFileName} : {})};
        let ingestion = null;
        if (mediaType === "document" && typeof hostAdapter.ingestDocument === "function") {
          try {
            ingestion = await hostAdapter.ingestDocument({
              asset, principal, fileName: assetFileName,
              requestId: randomUUID().toLowerCase()
            });
          } catch {
            ingestion = {ok: false, status: "failed", code: "DOCUMENT_INGESTION_FAILED"};
          }
        }
        return json(response, 201, {ok: true, asset, ...(ingestion ? {ingestion} : {})});
      } catch {
        return json(response, 400, {ok: false, code: "MEDIA_ASSET_REJECTED"});
      }
    }

    let envelope;
    try {
      envelope = await readJsonBody(request, maxBodyBytes);
    } catch (error) {
      return json(response, error.statusCode || 400, {
        ok: false,
        code: error.statusCode === 413 ? "REQUEST_TOO_LARGE" :
          error.statusCode === 415 ? "JSON_CONTENT_TYPE_REQUIRED" : "INVALID_JSON"
      });
    }

    const controller = new AbortController();
    request.once("aborted", () => controller.abort());
    try {
      const planApproval = typeof hostAdapter.getPlanApproval === "function"
        ? await hostAdapter.getPlanApproval(request, envelope, principal)
        : null;
      const result = await runtime.handle(envelope, {principal, signal: controller.signal, planApproval});
      if (response.destroyed) return;
      const status = result?.ok === true ? 200 :
        result?.code === "ACTOR_MISMATCH" || result?.code === "PLAN_APPROVAL_NOT_VERIFIED" ? 403 :
        result?.code === "GENERATIVE_CONVERSATION_UNAVAILABLE" || result?.code === "AUDIT_UNAVAILABLE" ? 503 : 400;
      return json(response, status, result);
    } catch {
      if (!response.destroyed) return json(response, 500, {ok: false, code: "REQUEST_DISPATCH_FAILED"});
    }
  });

  server.maxHeadersCount = 64;
  server.headersTimeout = 10_000;
  server.requestTimeout = 30_000;
  server.keepAliveTimeout = 5_000;
  return server;
}

async function main() {
  const adapterPath = process.env.OPENMIND_HOST_ADAPTER_MODULE;
  if (!adapterPath) throw new Error("OPENMIND_HOST_ADAPTER_MODULE must point to a trusted host adapter module");
  const namespace = await import(pathToFileURL(resolve(adapterPath)).href);
  if (typeof namespace.createHostAdapter !== "function") throw new Error("host adapter must export createHostAdapter()");
  const hostAdapter = await namespace.createHostAdapter({env: process.env});
  if (typeof hostAdapter?.initialize === "function") await hostAdapter.initialize();
  const runtimeOptions = hostAdapter.runtimeOptions || {};
  const runtime = await createOpenMindGenerativeRuntime(runtimeOptions);
  const allowedOrigins = String(process.env.OPENMIND_ALLOWED_ORIGINS || "").split(",").map(value => value.trim()).filter(Boolean);
  const server = createGenerativeApiServer({runtime, hostAdapter, maxAssetBytes: Number(process.env.OPENMIND_MEDIA_MAX_ASSET_BYTES || DEFAULT_MAX_ASSET_BYTES), allowedOrigins});
  const port = Number(process.env.PORT || 8080);
  const host = process.env.HOST || "127.0.0.1";
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT is invalid");
  server.listen(port, host, () => process.stdout.write("OpenMind Generative API listening on " + host + ":" + port + "\n"));
  const shutdown = () => server.close(async () => {
    if (typeof hostAdapter.close === "function") await hostAdapter.close();
    process.exit(0);
  });
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write("OpenMind API startup failed: " + (error?.message || String(error)) + "\n");
    process.exitCode = 1;
  });
}
