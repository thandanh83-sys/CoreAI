import { spawn as nodeSpawn } from "node:child_process";
import { createInterface } from "node:readline";
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MODULE_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = path.resolve(MODULE_DIR, "../../..");
const DEFAULT_WORKER = path.resolve(MODULE_DIR, "../../foundation_models/om0_worker.py");
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function providerError(code, message, extra = {}) {
  return Object.assign(new Error(message), { code, ...extra });
}

function normalizeContent(value, label) {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    const parts = value.map(part => {
      if (typeof part === "string") return part;
      if (part && typeof part === "object" && typeof part.text === "string") return part.text;
      return "";
    }).filter(Boolean);
    if (parts.length) return parts.join("");
  }
  throw new TypeError(label + " must be text");
}

function buildMessages(request) {
  if (!request || typeof request !== "object" || Array.isArray(request)) {
    throw new TypeError("request must be an object");
  }
  const messages = [];
  if (typeof request.systemPrompt === "string" && request.systemPrompt.trim()) {
    messages.push({ role: "system", content: request.systemPrompt.trim() });
  }
  if (Array.isArray(request.messages)) {
    request.messages.forEach((message, index) => {
      if (!message || typeof message !== "object" ||
          !["system", "user", "assistant"].includes(message.role)) {
        throw new TypeError("messages[" + index + "] has an unsupported role");
      }
      messages.push({
        role: message.role,
        content: normalizeContent(message.content, "messages[" + index + "].content")
      });
    });
  }
  const userParts = [];
  if (typeof request.prompt === "string" && request.prompt.trim()) userParts.push(request.prompt.trim());
  if (request.input !== undefined) userParts.push("INPUT_JSON:\n" + JSON.stringify(request.input));
  if (request.outputSchema !== undefined) {
    messages.unshift({
      role: "system",
      content: "Return only a JSON object that conforms to this schema. Do not add Markdown fences or commentary.\n" +
        JSON.stringify(request.outputSchema)
    });
  }
  if (userParts.length) messages.push({ role: "user", content: userParts.join("\n\n") });
  if (!messages.length || !messages.some(message => message.role === "user")) {
    throw new TypeError("request must contain at least one user message");
  }
  const totalChars = messages.reduce((sum, message) => sum + message.content.length, 0);
  if (totalChars > 1_000_000) throw new RangeError("request exceeds the 1 MiB text limit");
  return messages;
}

/**
 * Native OM-0 adapter. Node.js communicates with the local PyTorch model through
 * a private JSON-lines pipe; no HTTP listener, URL, API key or network transport
 * is created. One worker is kept alive per adapter to avoid reloading weights
 * for every turn.
 */
export function createNativeOM0Provider({
  id = "openmind-native-om0",
  model = "openmind-om0",
  checkpointPath = path.join(REPOSITORY_ROOT, "artifacts", "openmind-om0.pt"),
  pythonExecutable = process.env.OPENMIND_PYTHON || "python",
  workerPath = DEFAULT_WORKER,
  repositoryRoot = REPOSITORY_ROOT,
  device = "auto",
  timeoutMs = 120000,
  maxTokens = 2048,
  spawnImpl = nodeSpawn,
  startupTimeoutMs = 600000
} = {}) {
  if (typeof id !== "string" || !ID_PATTERN.test(id)) throw new TypeError("provider id must be a kebab-case identifier");
  if (model !== "openmind-om0") throw new TypeError("The native OM-0 adapter supports only openmind-om0");
  if (typeof checkpointPath !== "string" || !checkpointPath.trim()) throw new TypeError("checkpointPath is required");
  if (typeof pythonExecutable !== "string" || !pythonExecutable.trim()) throw new TypeError("pythonExecutable is required");
  if (typeof workerPath !== "string" || !workerPath.trim()) throw new TypeError("workerPath is required");
  if (!["auto", "cpu", "cuda", "mps"].includes(device)) throw new TypeError("device must be auto, cpu, cuda or mps");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 600000) throw new RangeError("timeoutMs must be between 1000 and 600000");
  if (!Number.isInteger(startupTimeoutMs) || startupTimeoutMs < 1000 || startupTimeoutMs > 900000) throw new RangeError("startupTimeoutMs must be between 1000 and 900000");
  if (!Number.isInteger(maxTokens) || maxTokens < 1 || maxTokens > 4096) throw new RangeError("maxTokens must be between 1 and 4096");
  if (typeof spawnImpl !== "function") throw new TypeError("spawnImpl must be a function");

  const checkpoint = path.resolve(checkpointPath);
  let child = null;
  let reader = null;
  let startupPromise = null;
  let startupResolve = null;
  let startupReject = null;
  let startupSettled = false;
  let startupTimer = null;
  let pending = null;
  let stderrTail = "";
  let sequence = 0;
  let closed = false;
  let queue = Promise.resolve();

  function detachWorker(reason = "Native OM-0 worker stopped") {
    if (startupTimer) clearTimeout(startupTimer);
    startupTimer = null;
    const activeChild = child;
    child = null;
    reader?.close();
    reader = null;
    startupPromise = null;
    if (pending) {
      const item = pending;
      pending = null;
      clearTimeout(item.timer);
      item.signal?.removeEventListener("abort", item.abort);
      item.reject(providerError("MODEL_PROVIDER_WORKER_STOPPED", reason));
    }
    if (activeChild && activeChild.exitCode === null && activeChild.signalCode === null) {
      try { activeChild.kill(); } catch { /* process may already have exited */ }
    }
  }

  function handleWorkerLine(line) {
    let message;
    try { message = JSON.parse(line); }
    catch {
      const error = providerError("MODEL_PROVIDER_WORKER_PROTOCOL", "Native OM-0 worker returned invalid JSON.");
      startupSettled = true;
      if (startupTimer) clearTimeout(startupTimer);
      startupTimer = null;
      startupReject?.(error);
      pending?.reject(error);
      detachWorker(error.message);
      return;
    }

    if (!startupSettled) {
      if (message?.type !== "ready" || message.ok !== true || message.model !== model) {
        const error = providerError("MODEL_PROVIDER_WORKER_START_FAILED", message?.error || "Native OM-0 worker did not become ready.", {
          stderr: stderrTail
        });
        startupSettled = true;
        if (startupTimer) clearTimeout(startupTimer);
        startupTimer = null;
        startupReject?.(error);
        detachWorker(error.message);
        return;
      }
      startupSettled = true;
      if (startupTimer) clearTimeout(startupTimer);
      startupTimer = null;
      startupResolve?.(message);
      return;
    }

    if (!pending) return;
    const item = pending;
    pending = null;
    clearTimeout(item.timer);
    item.signal?.removeEventListener("abort", item.abort);
    if (message?.ok !== true || typeof message.text !== "string") {
      item.reject(providerError(
        message?.code || "MODEL_PROVIDER_INFERENCE_FAILED",
        message?.error || "Native OM-0 inference failed."
      ));
      return;
    }
    item.resolve({
      text: message.text,
      model: message.model || model,
      finishReason: message.finish_reason || "stop",
      usage: message.usage && typeof message.usage === "object" ? message.usage : null
    });
  }

  async function ensureWorker() {
    if (closed) throw providerError("MODEL_PROVIDER_CLOSED", "Native OM-0 provider has been closed.");
    if (child && startupPromise) return startupPromise;

    let checkpointInfo;
    try { checkpointInfo = await stat(checkpoint); }
    catch { throw providerError("OM0_CHECKPOINT_NOT_FOUND", "OM-0 checkpoint not found: " + checkpoint); }
    if (!checkpointInfo.isFile()) throw providerError("OM0_CHECKPOINT_INVALID_PATH", "OM-0 checkpoint path is not a file.");

    stderrTail = "";
    startupSettled = false;
    const env = {};
    for (const key of ["PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "HOME", "USERPROFILE"]) {
      if (typeof process.env[key] === "string") env[key] = process.env[key];
    }
    const spawned = spawnImpl(pythonExecutable, [
      "-I", "-B", workerPath,
      "--checkpoint", checkpoint,
      "--device", device
    ], {
      cwd: repositoryRoot,
      shell: false,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
      env
    });
    if (!spawned || !spawned.stdin || !spawned.stdout || !spawned.stderr ||
        typeof spawned.once !== "function" || typeof spawned.kill !== "function") {
      throw new TypeError("spawnImpl must return a ChildProcess-like object with piped stdio");
    }
    child = spawned;
    reader = createInterface({ input: spawned.stdout });
    startupPromise = new Promise((resolve, reject) => {
      startupResolve = resolve;
      startupReject = reject;
      startupTimer = setTimeout(() => {
        if (startupSettled) return;
        startupSettled = true;
        const error = providerError("MODEL_PROVIDER_START_TIMEOUT", "Native OM-0 worker did not load its checkpoint before the startup timeout.", {
          stderr: stderrTail
        });
        reject(error);
        detachWorker(error.message);
      }, startupTimeoutMs);
      const finishStartup = (error) => {
        if (startupSettled) return;
        startupSettled = true;
        if (startupTimer) clearTimeout(startupTimer);
        startupTimer = null;
        reject(error);
        detachWorker(error.message);
      };
      reader.on("line", handleWorkerLine);
      spawned.stderr.setEncoding("utf8");
      spawned.stderr.on("data", chunk => {
        stderrTail = (stderrTail + chunk).slice(-8192);
      });
      spawned.once("error", error => finishStartup(providerError("MODEL_PROVIDER_WORKER_START_FAILED", error.message)));
      spawned.once("exit", (code, signal) => {
        if (!startupSettled) {
          finishStartup(providerError("MODEL_PROVIDER_WORKER_START_FAILED",
            "Native OM-0 worker exited before readiness (code " + code + ", signal " + signal + ").", { stderr: stderrTail }));
        } else if (child === spawned) {
          const active = pending;
          pending = null;
          child = null;
          reader?.close();
          reader = null;
          startupPromise = null;
          if (active) {
            clearTimeout(active.timer);
            active.signal?.removeEventListener("abort", active.abort);
            active.reject(providerError("MODEL_PROVIDER_WORKER_EXITED", "Native OM-0 worker exited during inference.", { stderr: stderrTail }));
          }
        }
      });
    });
    return startupPromise;
  }

  function sendRequest(payload, signal) {
    return new Promise((resolve, reject) => {
      if (!child || child.exitCode !== null || child.signalCode !== null) {
        reject(providerError("MODEL_PROVIDER_WORKER_UNAVAILABLE", "Native OM-0 worker is not running."));
        return;
      }
      if (signal?.aborted) {
        reject(providerError("MODEL_PROVIDER_ABORTED", "Native OM-0 inference was cancelled."));
        return;
      }
      const id = ++sequence;
      const timer = setTimeout(() => {
        if (!pending || pending.id !== id) return;
        pending = null;
        reject(providerError("MODEL_PROVIDER_ABORTED", "Native OM-0 inference timed out.", { timeout: true }));
        detachWorker("Native OM-0 inference timed out.");
      }, timeoutMs);
      const abort = () => {
        if (!pending || pending.id !== id) return;
        pending = null;
        clearTimeout(timer);
        reject(providerError("MODEL_PROVIDER_ABORTED", "Native OM-0 inference was cancelled."));
        detachWorker("Native OM-0 inference was cancelled.");
      };
      pending = { id, resolve, reject, timer, signal, abort };
      signal?.addEventListener("abort", abort, { once: true });
      try {
        child.stdin.write(JSON.stringify({ id, ...payload }) + "\n", error => {
          if (!error || !pending || pending.id !== id) return;
          pending = null;
          clearTimeout(timer);
          signal?.removeEventListener("abort", abort);
          reject(providerError("MODEL_PROVIDER_WORKER_WRITE_FAILED", error.message));
          detachWorker("Could not write to native OM-0 worker.");
        });
      } catch (error) {
        pending = null;
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        reject(providerError("MODEL_PROVIDER_WORKER_WRITE_FAILED", error.message));
        detachWorker("Could not write to native OM-0 worker.");
      }
    });
  }

  const provider = {
    id,
    localOnly: true,
    transport: "native-stdio",
    operations: ["generate-text", "generate-plan"],
    capabilities: ["text-generation", "structured-output", "local-inference", "offline-inference"],
    models: [model],
    priority: 100,
    enabled: true,
    async healthCheck() {
      try {
        const ready = await ensureWorker();
        return {
          ok: true,
          status: "ready",
          providerId: id,
          model,
          backend: "native-stdio",
          checkpoint,
          device: ready.device || device
        };
      } catch (error) {
        return {
          ok: false,
          status: "unavailable",
          code: error.code || "MODEL_PROVIDER_UNAVAILABLE",
          error: error.message
        };
      }
    },
    async invoke({ request, model: requestedModel = null, signal = null } = {}) {
      if (requestedModel !== null && requestedModel !== model) {
        throw providerError("MODEL_MISMATCH", "The requested model does not match the native OM-0 provider.");
      }
      if (signal !== null && (
        typeof signal.aborted !== "boolean" ||
        typeof signal.addEventListener !== "function" ||
        typeof signal.removeEventListener !== "function"
      )) throw new TypeError("signal must be an AbortSignal");
      const messages = buildMessages(request);
      const requestedMax = request.max_tokens ?? request.maxTokens ?? maxTokens;
      if (!Number.isInteger(requestedMax) || requestedMax < 1 || requestedMax > 4096) {
        throw providerError("INVALID_MAX_TOKENS", "max_tokens must be between 1 and 4096.");
      }
      const temperature = request.temperature ?? 0.8;
      if (typeof temperature !== "number" || !Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
        throw providerError("INVALID_TEMPERATURE", "temperature must be between 0 and 2.");
      }
      const task = queue.then(async () => {
        await ensureWorker();
        return sendRequest({ messages, max_new_tokens: requestedMax, temperature }, signal);
      });
      queue = task.catch(() => {});
      return task;
    },
    async close() {
      if (closed) return;
      closed = true;
      detachWorker("Native OM-0 provider closed.");
    }
  };
  return Object.freeze(provider);
}

export default createNativeOM0Provider;
