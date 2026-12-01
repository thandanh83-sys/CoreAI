import { createServer } from "node:http";
import { timingSafeEqual, randomUUID } from "node:crypto";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "::1"]);
const ALLOWED_ROLES = new Set(["system", "user", "assistant"]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function json(response, status, payload) {
  if (response.destroyed || response.writableEnded) return;
  const body = Buffer.from(JSON.stringify(payload), "utf8");
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": String(body.byteLength),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  response.end(body);
}

function hasBearerToken(request, token) {
  const header = request.headers.authorization;
  if (typeof header !== "string" || !header.startsWith("Bearer ")) return false;
  const supplied = Buffer.from(header.slice(7), "utf8");
  const expected = Buffer.from(token, "utf8");
  return supplied.byteLength === expected.byteLength && timingSafeEqual(supplied, expected);
}

async function readJsonBody(request, maxBodyBytes) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.byteLength;
    if (size > maxBodyBytes) {
      const error = new Error("Request body exceeds configured limit");
      error.code = "REQUEST_BODY_TOO_LARGE";
      throw error;
    }
    chunks.push(chunk);
  }
  if (!size) {
    const error = new Error("Request body is required");
    error.code = "EMPTY_REQUEST_BODY";
    throw error;
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("Request body must be valid JSON");
    error.code = "INVALID_JSON";
    throw error;
  }
}

function validateChatRequest(body) {
  if (!isRecord(body)) return { ok: false, code: "INVALID_REQUEST_BODY" };
  const allowed = new Set(["model", "messages", "temperature", "max_tokens", "stream"]);
  if (Object.keys(body).some(key => !allowed.has(key))) return { ok: false, code: "UNSUPPORTED_REQUEST_PROPERTY" };
  if (typeof body.model !== "string" || !body.model.trim() || body.model.length > 200) {
    return { ok: false, code: "INVALID_MODEL" };
  }
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 100) {
    return { ok: false, code: "INVALID_MESSAGES" };
  }
  for (const [index, message] of body.messages.entries()) {
    if (!isRecord(message) || Object.keys(message).some(key => !["role", "content"].includes(key)) ||
        !ALLOWED_ROLES.has(message.role) || typeof message.content !== "string" ||
        message.content.length > 200000) {
      return { ok: false, code: "INVALID_MESSAGE_" + index };
    }
  }
  if (body.stream !== undefined && body.stream !== false) return { ok: false, code: "STREAMING_NOT_SUPPORTED" };
  if (body.max_tokens !== undefined &&
      (!Number.isInteger(body.max_tokens) || body.max_tokens < 1 || body.max_tokens > 8192)) {
    return { ok: false, code: "INVALID_MAX_TOKENS" };
  }
  if (body.temperature !== undefined &&
      (typeof body.temperature !== "number" || !Number.isFinite(body.temperature) ||
       body.temperature < 0 || body.temperature > 2)) {
    return { ok: false, code: "INVALID_TEMPERATURE" };
  }
  return { ok: true };
}

/**
 * A deliberately narrow, authenticated, loopback-only model API gateway.
 * It forwards only chat-completion requests to an injected ModelProviderRouter.
 * It is not a general-purpose HTTP CONNECT, SOCKS, TLS interception or egress proxy.
 */
export async function createOpenMindModelGateway({
  router,
  token,
  authorize,
  host = "127.0.0.1",
  port = 8766,
  maxBodyBytes = 1_048_576,
  maxConcurrentRequests = 16,
  requestsPerMinute = 60,
  requestTimeoutMs = 120000
} = {}) {
  if (!router || typeof router.invoke !== "function" || typeof router.list !== "function") {
    throw new TypeError("router must implement invoke() and list()");
  }
  if (typeof token !== "string" || token.length < 32) {
    throw new TypeError("gateway token must contain at least 32 characters");
  }
  if (typeof authorize !== "function") throw new TypeError("host-injected authorize() is required");
  if (!LOOPBACK_HOSTS.has(host)) throw new TypeError("model gateway may bind only to an explicit loopback address");
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new RangeError("port must be between 0 and 65535");
  if (!Number.isSafeInteger(maxBodyBytes) || maxBodyBytes < 1024 || maxBodyBytes > 16 * 1024 * 1024) {
    throw new RangeError("maxBodyBytes must be between 1024 and 16 MiB");
  }
  if (!Number.isSafeInteger(maxConcurrentRequests) || maxConcurrentRequests < 1 || maxConcurrentRequests > 1024) {
    throw new RangeError("maxConcurrentRequests must be between 1 and 1024");
  }
  if (!Number.isSafeInteger(requestsPerMinute) || requestsPerMinute < 1 || requestsPerMinute > 100000) {
    throw new RangeError("requestsPerMinute must be between 1 and 100000");
  }
  if (!Number.isSafeInteger(requestTimeoutMs) || requestTimeoutMs < 1000 || requestTimeoutMs > 600000) {
    throw new RangeError("requestTimeoutMs must be between 1000 and 600000");
  }
  let activeRequests = 0;
  const rateBuckets = new Map();

  const server = createServer(async (request, response) => {
    const requestId = randomUUID();
    try {
      if (request.method === "GET" && request.url === "/health") {
        return json(response, 200, { ok: true, service: "openmind-model-gateway" });
      }
      if (request.url === "/v1/models" && request.method === "GET") {
        if (!hasBearerToken(request, token)) return json(response, 401, { error: { code: "UNAUTHENTICATED" } });
        const models = [...new Set(router.list().filter(item => item.enabled).flatMap(item => item.models))];
        return json(response, 200, { object: "list", data: models.map(id => ({ id, object: "model", owned_by: "openmind" })) });
      }
      if (request.method !== "POST" || request.url !== "/v1/chat/completions") {
        return json(response, 404, { error: { code: "ROUTE_NOT_FOUND" } });
      }
      if (!hasBearerToken(request, token)) return json(response, 401, { error: { code: "UNAUTHENTICATED" } });
      const remoteAddress = request.socket.remoteAddress || "unknown";
      const now = Date.now();
      const bucket = rateBuckets.get(remoteAddress) || { start: now, count: 0 };
      if (now - bucket.start >= 60_000) { bucket.start = now; bucket.count = 0; }
      bucket.count += 1;
      rateBuckets.set(remoteAddress, bucket);
      if (rateBuckets.size > 10_000) {
        for (const [key, value] of rateBuckets) if (now - value.start >= 60_000) rateBuckets.delete(key);
      }
      if (bucket.count > requestsPerMinute) return json(response, 429, { error: { code: "RATE_LIMITED" } });

      let body;
      try {
        body = await readJsonBody(request, maxBodyBytes);
      } catch (error) {
        return json(response, error.code === "REQUEST_BODY_TOO_LARGE" ? 413 : 400, {
          error: { code: error.code || "INVALID_REQUEST_BODY" }
        });
      }
      const validation = validateChatRequest(body);
      if (!validation.ok) return json(response, 400, { error: { code: validation.code } });

      let allowed = false;
      try {
        allowed = await authorize({
          requestId,
          model: body.model,
          operation: "generate-text",
          remoteAddress: request.socket.remoteAddress
        }) === true;
      } catch {
        allowed = false;
      }
      if (!allowed) return json(response, 403, { error: { code: "MODEL_REQUEST_NOT_AUTHORIZED" } });

      if (activeRequests >= maxConcurrentRequests) {
        return json(response, 503, { error: { code: "GATEWAY_CAPACITY_EXCEEDED", request_id: requestId } });
      }
      activeRequests += 1;
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), requestTimeoutMs);
      const abortRequest = () => controller.abort();
      request.once("aborted", abortRequest);
      response.once("close", () => { if (!response.writableEnded) abortRequest(); });
      let routed;
      try {
        routed = await router.invoke(
          { messages: body.messages, ...(body.temperature === undefined ? {} : { temperature: body.temperature }),
            ...(body.max_tokens === undefined ? {} : { max_tokens: body.max_tokens }) },
          { operation: "generate-text", model: body.model, requiredCapabilities: ["text-generation"], signal: controller.signal }
        );
      } catch {
        return json(response, 502, { error: { code: "MODEL_PROVIDER_FAILED", request_id: requestId } });
      } finally {
        clearTimeout(timeoutHandle);
        request.removeListener("aborted", abortRequest);
        activeRequests -= 1;
      }
      if (!routed?.ok || typeof routed.result?.text !== "string") {
        return json(response, 503, { error: { code: routed?.code || "MODEL_PROVIDER_UNAVAILABLE", request_id: requestId } });
      }
      return json(response, 200, {
        id: "chatcmpl-" + requestId,
        object: "chat.completion",
        created: Math.floor(Date.now() / 1000),
        model: body.model,
        choices: [{ index: 0, message: { role: "assistant", content: routed.result.text }, finish_reason: routed.result.finishReason || "stop" }],
        ...(routed.result.usage ? { usage: routed.result.usage } : {})
      });
    } catch {
      return json(response, 500, { error: { code: "MODEL_GATEWAY_INTERNAL_ERROR", request_id: requestId } });
    }
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      server.removeListener("error", reject);
      resolve();
    });
  });
  const address = server.address();
  return {
    server,
    address,
    async close() {
      if (!server.listening) return;
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  };
}

export default createOpenMindModelGateway;
