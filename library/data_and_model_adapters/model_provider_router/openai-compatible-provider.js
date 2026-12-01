import { ID_PATTERN, isRecord, normalizeStringArray } from "./utils.js";

function normalizeChatContent(content, label = "message content") {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const chunks = content.map(part => {
      if (typeof part === "string") return part;
      if (isRecord(part) && typeof part.text === "string") return part.text;
      return "";
    }).filter(Boolean);
    if (chunks.length) return chunks.join("");
  }
  throw new TypeError(label + " must contain text");
}

function buildOpenAICompatibleMessages(request) {
  if (!isRecord(request)) throw new TypeError("request must be an object");
  const messages = [];
  if (typeof request.systemPrompt === "string" && request.systemPrompt.trim()) {
    messages.push({role:"system",content:request.systemPrompt.trim()});
  }
  if (Array.isArray(request.messages)) {
    for (let index = 0; index < request.messages.length; index += 1) {
      const message = request.messages[index];
      if (!isRecord(message) || !["system","user","assistant"].includes(message.role)) {
        throw new TypeError("messages[" + index + "] has an unsupported role");
      }
      messages.push({
        role:message.role,
        content:normalizeChatContent(message.content,"messages[" + index + "].content")
      });
    }
  }
  const userSections = [];
  if (typeof request.prompt === "string" && request.prompt.trim()) userSections.push(request.prompt.trim());
  if (request.input !== undefined) userSections.push("INPUT_JSON:\n" + JSON.stringify(request.input));
  if (request.outputSchema !== undefined) userSections.push("OUTPUT_SCHEMA_JSON:\n" + JSON.stringify(request.outputSchema));
  if (userSections.length) messages.push({role:"user",content:userSections.join("\n\n")});
  if (!messages.length) throw new TypeError("request must contain prompt, messages or input");
  if (!messages.some(message => message.role === "user")) throw new TypeError("request must contain at least one user message");
  if (request.outputSchema !== undefined) {
    const instruction = "Return only a JSON object that conforms to the supplied output schema. Do not add Markdown fences or commentary.";
    const systemMessage = messages.find(message => message.role === "system");
    if (systemMessage) systemMessage.content += "\n\n" + instruction;
    else messages.unshift({role:"system",content:instruction});
  }
  return messages;
}

function codedError(code, message, extra = {}) {
  const error = new Error(message);
  error.code = code;
  Object.assign(error,extra);
  return error;
}

/**
 * Actual HTTP provider for OpenAI Chat Completions-compatible servers.
 * Uses host/global fetch, optional injected credentials, bounded timeout and no retry.
 */
export function createOpenAICompatibleProvider({
  id = "openai-compatible-local",
  baseURL = "http://127.0.0.1:11434/v1",
  model,
  apiKey = null,
  operations = ["generate-text","generate-plan"],
  capabilities = ["text-generation","structured-output"],
  priority = 0,
  enabled = true,
  timeoutMs = 120000,
  maxTokens = 2048,
  temperature = null,
  fetchImpl = globalThis.fetch,
  headers = {}
} = {}) {
  if (typeof id !== "string" || !ID_PATTERN.test(id)) throw new TypeError("provider id must be a kebab-case identifier");
  if (typeof model !== "string" || !model.trim()) throw new TypeError("model is required");
  if (typeof baseURL !== "string" || !baseURL.trim()) throw new TypeError("baseURL is required");
  const parsedURL = new URL(baseURL);
  if (!["http:","https:"].includes(parsedURL.protocol) || parsedURL.username || parsedURL.password || parsedURL.search || parsedURL.hash) {
    throw new TypeError("baseURL must be an http(s) URL without credentials, query or fragment");
  }
  const loopbackHosts = new Set(["localhost","127.0.0.1","::1","[::1]"]);
  if (parsedURL.protocol === "http:" && !loopbackHosts.has(parsedURL.hostname)) {
    throw new TypeError("non-loopback model servers must use HTTPS");
  }
  const endpoint = parsedURL.toString().replace(/\/+$/,"") + "/chat/completions";
  if (apiKey !== null && (typeof apiKey !== "string" || !apiKey.trim())) throw new TypeError("apiKey must be null or a non-empty string");
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be available in the host runtime");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 600000) throw new RangeError("timeoutMs must be between 1000 and 600000");
  if (maxTokens !== null && (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 131072)) throw new RangeError("maxTokens must be null or an integer between 1 and 131072");
  if (temperature !== null && (typeof temperature !== "number" || !Number.isFinite(temperature) || temperature < 0 || temperature > 2)) {
    throw new RangeError("temperature must be null or a number between 0 and 2");
  }
  if (!isRecord(headers) || Object.entries(headers).some(([key,value]) =>
      !key.trim() || typeof value !== "string" || ["authorization","host"].includes(key.toLocaleLowerCase()))) {
    throw new TypeError("headers must contain string values and cannot override authorization or host");
  }
  const operationList = normalizeStringArray(operations,"operations",{required:true});
  const capabilityList = normalizeStringArray(capabilities,"capabilities",{required:true});
  if (!Number.isSafeInteger(priority)) throw new TypeError("priority must be a safe integer");
  if (typeof enabled !== "boolean") throw new TypeError("enabled must be boolean");
  const modelId = model.trim();

  return Object.freeze({
    id,
    operations:operationList,
    capabilities:capabilityList,
    models:[modelId],
    priority,
    enabled,
    healthCheck: async ({ signal = null } = {}) => {
      if (signal !== null && (
        typeof signal.aborted !== "boolean" ||
        typeof signal.addEventListener !== "function" ||
        typeof signal.removeEventListener !== "function"
      )) throw new TypeError("signal must be an AbortSignal");
      const controller = new AbortController();
      let timeoutHandle = null;
      let callerAbort = null;
      if (signal?.aborted) controller.abort();
      else if (signal) {
        callerAbort = () => controller.abort();
        signal.addEventListener("abort", callerAbort, { once: true });
      }
      timeoutHandle = setTimeout(() => controller.abort(), Math.min(timeoutMs, 10000));
      try {
        const response = await fetchImpl(parsedURL.toString().replace(/\/+$/, "") + "/models", {
          method: "GET",
          headers: { ...(apiKey ? { authorization: "Bearer " + apiKey } : {}), ...headers },
          signal: controller.signal,
          redirect: "error"
        });
        if (!response.ok) {
          return { ok: false, status: "unavailable", code: "MODEL_PROVIDER_PROBE_HTTP_ERROR", httpStatus: response.status };
        }
        let payload;
        try { payload = await response.json(); }
        catch { return { ok: false, status: "unverified", code: "MODEL_PROVIDER_PROBE_INVALID_RESPONSE" }; }
        const models = Array.isArray(payload?.data) ? payload.data : null;
        const modelAvailable = models
          ? models.some(item => item && (item.id === modelId || item.name === modelId))
          : null;
        return modelAvailable === true
          ? { ok: true, status: "reachable", providerId: id, model: modelId, modelAvailable: true }
          : { ok: false, status: "unverified", code: "MODEL_PROVIDER_MODEL_UNVERIFIED", providerId: id, model: modelId, modelAvailable };
      } catch {
        return {
          ok: false,
          status: "unavailable",
          code: controller.signal.aborted ? "MODEL_PROVIDER_PROBE_ABORTED" : "MODEL_PROVIDER_CONNECTION_FAILED"
        };
      } finally {
        clearTimeout(timeoutHandle);
        if (signal && callerAbort) signal.removeEventListener("abort", callerAbort);
      }
    },
    invoke:async ({request,model:requestedModel=null,signal=null}={}) => {
      if (requestedModel !== null && requestedModel !== modelId) throw codedError("MODEL_MISMATCH","The requested model does not match this provider.");
      const messages = buildOpenAICompatibleMessages(request);
      if (request.max_tokens !== undefined &&
          (!Number.isInteger(request.max_tokens) || request.max_tokens < 1 || request.max_tokens > 131072)) {
        throw codedError("INVALID_MAX_TOKENS", "max_tokens must be an integer between 1 and 131072.");
      }
      if (request.temperature !== undefined &&
          (typeof request.temperature !== "number" || !Number.isFinite(request.temperature) ||
           request.temperature < 0 || request.temperature > 2)) {
        throw codedError("INVALID_TEMPERATURE", "temperature must be between 0 and 2.");
      }
      if (signal !== null && (
        typeof signal.aborted !== "boolean" ||
        typeof signal.addEventListener !== "function" ||
        typeof signal.removeEventListener !== "function"
      )) throw new TypeError("signal must be an AbortSignal");
      const controller = new AbortController();
      let timeoutHandle = null;
      let callerAbort = null;
      if (signal?.aborted) controller.abort();
      else if (signal) {
        callerAbort = () => controller.abort();
        signal.addEventListener("abort",callerAbort,{once:true});
      }
      timeoutHandle = setTimeout(() => controller.abort(),timeoutMs);
      const body = {
        model:modelId,
        messages,
        stream:false,
        ...((request.max_tokens ?? maxTokens) === null ? {} : {max_tokens:request.max_tokens ?? maxTokens}),
        ...((request.temperature ?? temperature) === null ? {} : {temperature:request.temperature ?? temperature}),
        ...(request.outputSchema === undefined ? {} : {response_format:{type:"json_object"}})
      };
      try {
        const response = await fetchImpl(endpoint,{
          method:"POST",
          headers:{
            "content-type":"application/json",
            ...(apiKey ? {authorization:"Bearer " + apiKey} : {}),
            ...headers
          },
          body:JSON.stringify(body),
          signal:controller.signal,
          redirect:"error"
        });
        let payload;
        try { payload = await response.json(); }
        catch { throw codedError("MODEL_PROVIDER_INVALID_RESPONSE","The model server returned invalid JSON."); }
        if (!response.ok) throw codedError("MODEL_PROVIDER_HTTP_ERROR","The model server returned HTTP " + response.status + ".",{status:response.status});
        const content = payload?.choices?.[0]?.message?.content;
        let generatedText;
        try { generatedText=normalizeChatContent(content,"model response"); }
        catch { throw codedError("MODEL_PROVIDER_INVALID_RESPONSE","The model server returned no usable text content."); }
        return {
          text:generatedText,
          model:typeof payload.model === "string" ? payload.model : modelId,
          finishReason:payload.choices?.[0]?.finish_reason ?? null,
          usage:isRecord(payload.usage) ? payload.usage : null
        };
      } catch (error) {
        if (controller.signal.aborted) {
          throw codedError("MODEL_PROVIDER_ABORTED","The model request was cancelled or timed out.",{timeout:!signal?.aborted});
        }
        if (error?.code) throw error;
        throw codedError("MODEL_PROVIDER_CONNECTION_FAILED","Could not reach the configured model server.");
      } finally {
        clearTimeout(timeoutHandle);
        if (signal && callerAbort) signal.removeEventListener("abort",callerAbort);
      }
    }
  });
}
