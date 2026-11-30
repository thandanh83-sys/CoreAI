import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createInterface } from "node:readline/promises";

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeStringArray(value, name, {required = false} = {}) {
  if (value === undefined && !required) return [];
  if (!Array.isArray(value) || (required && value.length === 0) ||
      !value.every(item => typeof item === "string" && item.trim())) {
    throw new TypeError(name + " must be " + (required ? "a non-empty" : "an") + " array of non-empty strings");
  }
  const normalized = value.map(item => item.trim());
  if (new Set(normalized).size !== normalized.length) {
    throw new Error(name + " must not contain duplicates");
  }
  return normalized;
}

function normalizeProvider(provider, index) {
  if (!isRecord(provider)) throw new TypeError("providers[" + index + "] must be an object");
  if (typeof provider.id !== "string" || !ID_PATTERN.test(provider.id)) {
    throw new TypeError("providers[" + index + "].id must be a kebab-case identifier");
  }
  const operations = normalizeStringArray(provider.operations, "provider " + provider.id + ".operations", {required: true});
  const capabilities = normalizeStringArray(provider.capabilities, "provider " + provider.id + ".capabilities");
  const models = normalizeStringArray(provider.models, "provider " + provider.id + ".models");
  const priority = provider.priority ?? 0;
  const enabled = provider.enabled ?? true;
  if (!Number.isSafeInteger(priority)) throw new TypeError("provider " + provider.id + ".priority must be a safe integer");
  if (typeof enabled !== "boolean") throw new TypeError("provider " + provider.id + ".enabled must be boolean");
  if (typeof provider.invoke !== "function") throw new TypeError("provider " + provider.id + ".invoke must be a function");
  return Object.freeze({
    id: provider.id,
    operations: Object.freeze(operations),
    capabilities: Object.freeze(capabilities),
    models: Object.freeze(models),
    priority,
    enabled,
    invoke: provider.invoke
  });
}

function publicProvider(provider) {
  return {
    id: provider.id,
    operations: [...provider.operations],
    capabilities: [...provider.capabilities],
    models: [...provider.models],
    priority: provider.priority,
    enabled: provider.enabled
  };
}

/**
 * Provider-independent adapter selector.
 *
 * It only selects and invokes caller-injected adapters. It does not implement
 * network transport, credentials, model discovery, retries or automatic
 * failover. A failed invocation is surfaced to the caller without replay.
 */
export class ModelProviderRouter {
  constructor({providers = []} = {}) {
    if (!Array.isArray(providers)) throw new TypeError("providers must be an array");
    this.providers = new Map();
    providers.forEach((provider, index) => {
      const normalized = normalizeProvider(provider, index);
      if (this.providers.has(normalized.id)) throw new Error("Duplicate provider id: " + normalized.id);
      this.providers.set(normalized.id, normalized);
    });
  }

  register(provider) {
    const normalized = normalizeProvider(provider, this.providers.size);
    if (this.providers.has(normalized.id)) throw new Error("Duplicate provider id: " + normalized.id);
    this.providers.set(normalized.id, normalized);
    return normalized.id;
  }

  unregister(providerId) {
    return this.providers.delete(providerId);
  }

  list({enabledOnly = true} = {}) {
    if (typeof enabledOnly !== "boolean") throw new TypeError("enabledOnly must be boolean");
    return [...this.providers.values()]
      .filter(provider => !enabledOnly || provider.enabled)
      .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))
      .map(publicProvider);
  }

  resolve({
    operation,
    model = null,
    requiredCapabilities = [],
    preferredProvider = null,
    excludedProviders = []
  } = {}) {
    if (typeof operation !== "string" || !operation.trim()) throw new TypeError("operation is required");
    if (model !== null && (typeof model !== "string" || !model.trim())) throw new TypeError("model must be null or a non-empty string");
    const required = normalizeStringArray(requiredCapabilities, "requiredCapabilities");
    const excluded = normalizeStringArray(excludedProviders, "excludedProviders");
    if (preferredProvider !== null && (typeof preferredProvider !== "string" || !preferredProvider.trim())) {
      throw new TypeError("preferredProvider must be null or a non-empty string");
    }

    const candidates = [...this.providers.values()].filter(provider => {
      if (!provider.enabled || excluded.includes(provider.id)) return false;
      if (!provider.operations.includes(operation.trim())) return false;
      if (model !== null && !provider.models.includes(model.trim())) return false;
      return required.every(capability => provider.capabilities.includes(capability));
    });

    if (preferredProvider !== null) {
      const preferred = candidates.find(provider => provider.id === preferredProvider);
      if (!preferred) {
        return {ok: false, code: "PREFERRED_PROVIDER_UNAVAILABLE", providerId: preferredProvider};
      }
      return {ok: true, provider: publicProvider(preferred), alternatives: candidates.filter(item => item.id !== preferred.id).map(publicProvider)};
    }

    candidates.sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
    if (!candidates.length) return {ok: false, code: "NO_PROVIDER_MATCH"};
    return {
      ok: true,
      provider: publicProvider(candidates[0]),
      alternatives: candidates.slice(1).map(publicProvider)
    };
  }

  async invoke(request, options = {}) {
    if (!isRecord(request)) throw new TypeError("request must be an object");
    if (!isRecord(options)) throw new TypeError("options must be an object");
    const {signal = null, ...selectionOptions} = options;
    if (signal !== null && (
      typeof signal.aborted !== "boolean" ||
      typeof signal.addEventListener !== "function" ||
      typeof signal.removeEventListener !== "function"
    )) {
      throw new TypeError("signal must be an AbortSignal");
    }
    const selection = this.resolve(selectionOptions);
    if (!selection.ok) return selection;
    const adapter = this.providers.get(selection.provider.id);
    const result = await adapter.invoke({
      request,
      operation: selectionOptions.operation,
      model: selectionOptions.model ?? null,
      signal
    });
    return {ok: true, providerId: adapter.id, model: selectionOptions.model ?? null, result};
  }
}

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
    invoke:async ({request,model:requestedModel=null,signal=null}={}) => {
      if (requestedModel !== null && requestedModel !== modelId) throw codedError("MODEL_MISMATCH","The requested model does not match this provider.");
      const messages = buildOpenAICompatibleMessages(request);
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
        ...(maxTokens === null ? {} : {max_tokens:maxTokens}),
        ...(temperature === null ? {} : {temperature}),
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
          signal:controller.signal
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

/**
 * Shared text-generation facade. It uses only providers explicitly registered
 * in ModelProviderRouter and never adds retry, fallback or transport behavior.
 */
export class GenerativeAI {
  constructor({
    router,
    model = null,
    operation = "generate-text",
    requiredCapabilities = ["text-generation"]
  } = {}) {
    if (!router || typeof router.invoke !== "function") throw new TypeError("router must implement invoke()");
    if (model !== null && (typeof model !== "string" || !model.trim())) {
      throw new TypeError("model must be null or a non-empty string");
    }
    if (typeof operation !== "string" || !operation.trim()) throw new TypeError("operation is required");
    this.requiredCapabilities = normalizeStringArray(requiredCapabilities,"requiredCapabilities");
    this.router = router;
    this.model = model;
    this.operation = operation.trim();
  }

  async generate({prompt = null,systemPrompt = null,messages = null,model = this.model,signal = null} = {}) {
    if (prompt !== null && (typeof prompt !== "string" || !prompt.trim())) {
      throw new TypeError("prompt must be null or a non-empty string");
    }
    if (systemPrompt !== null && (typeof systemPrompt !== "string" || !systemPrompt.trim())) {
      throw new TypeError("systemPrompt must be null or a non-empty string");
    }
    if (messages !== null && (!Array.isArray(messages) || !messages.length ||
        !messages.every(message => isRecord(message) &&
          typeof message.role === "string" && message.role.trim() &&
          typeof message.content === "string"))) {
      throw new TypeError("messages must be a non-empty array of role/content messages");
    }
    if (!prompt && !messages) throw new TypeError("prompt or messages is required");
    if (model !== null && (typeof model !== "string" || !model.trim())) {
      throw new TypeError("model must be null or a non-empty string");
    }

    const request = {
      ...(systemPrompt ? {systemPrompt:systemPrompt.trim()} : {}),
      ...(prompt ? {prompt:prompt.trim()} : {}),
      ...(messages ? {messages:messages.map(message => ({role:message.role.trim(),content:message.content}))} : {})
    };
    try {
      const routed = await this.router.invoke(request,{
        operation:this.operation,
        model,
        requiredCapabilities:this.requiredCapabilities,
        signal
      });
      if (!routed.ok) return {ok:false,status:"unavailable",code:routed.code};
      const output = routed.result;
      const text = typeof output === "string" ? output : isRecord(output) && typeof output.text === "string" ? output.text : null;
      return {
        ok:true,
        status:"generated",
        providerId:routed.providerId,
        model:isRecord(output) && typeof output.model === "string" ? output.model : routed.model,
        text,
        output,
        usage:isRecord(output) && isRecord(output.usage) ? output.usage : null,
        finishReason:isRecord(output) ? output.finishReason ?? null : null
      };
    } catch (error) {
      return {
        ok:false,
        status:"failed",
        code:error?.code || (error?.name === "AbortError" ? "GENERATION_ABORTED" : "GENERATION_FAILED")
      };
    }
  }
}

/**
 * Bounded in-memory multi-turn conversation layer over GenerativeAI.
 * Only successful user/assistant messages are retained.
 */
export class GenerativeConversation {
  constructor({
    generativeAI,
    systemPrompt = "You are OpenMind, a helpful Vietnamese-first AI assistant. Answer clearly, distinguish verified facts from uncertainty, and do not claim that tools or actions ran unless they actually did.",
    maxHistoryMessages = 20,
    maxSessions = 100,
    maxMessageChars = 20000
  } = {}) {
    if (!generativeAI || typeof generativeAI.generate !== "function") throw new TypeError("generativeAI must implement generate()");
    if (typeof systemPrompt !== "string" || !systemPrompt.trim()) throw new TypeError("systemPrompt is required");
    if (!Number.isInteger(maxHistoryMessages) || maxHistoryMessages < 2 || maxHistoryMessages > 100) throw new RangeError("maxHistoryMessages must be between 2 and 100");
    if (!Number.isInteger(maxSessions) || maxSessions < 1 || maxSessions > 10000) throw new RangeError("maxSessions must be between 1 and 10000");
    if (!Number.isInteger(maxMessageChars) || maxMessageChars < 100 || maxMessageChars > 1000000) throw new RangeError("maxMessageChars must be between 100 and 1000000");
    this.generativeAI = generativeAI;
    this.systemPrompt = systemPrompt.trim();
    this.maxHistoryMessages = maxHistoryMessages - (maxHistoryMessages % 2);
    this.maxSessions = maxSessions;
    this.maxMessageChars = maxMessageChars;
    this.sessions = new Map();
    this.queues = new Map();
  }

  async reply({sessionId,message,signal=null,systemPrompt=this.systemPrompt} = {}) {
    if (typeof sessionId !== "string" || !sessionId.trim() || sessionId.length > 160) throw new TypeError("sessionId must be a non-empty string of at most 160 characters");
    if (typeof message !== "string" || !message.trim() || message.length > this.maxMessageChars) throw new TypeError("message must be non-empty and within maxMessageChars");
    if (typeof systemPrompt !== "string" || !systemPrompt.trim()) throw new TypeError("systemPrompt is required");
    const key = sessionId.trim();
    const previous = this.queues.get(key) || Promise.resolve();
    const task = previous.catch(() => undefined).then(() => this._reply({
      sessionId:key,message:message.trim(),signal,systemPrompt:systemPrompt.trim()
    }));
    this.queues.set(key,task);
    try { return await task; }
    finally { if (this.queues.get(key) === task) this.queues.delete(key); }
  }

  async _reply({sessionId,message,signal,systemPrompt}) {
    let session = this.sessions.get(sessionId);
    if (!session) {
      if (this.sessions.size >= this.maxSessions) {
        const oldest = [...this.sessions.entries()].sort((a,b) => a[1].lastAccess - b[1].lastAccess)[0];
        if (oldest) this.sessions.delete(oldest[0]);
      }
      session = {messages:[],lastAccess:Date.now()};
    }
    const messages = [
      {role:"system",content:systemPrompt},
      ...session.messages,
      {role:"user",content:message}
    ];
    const generated = await this.generativeAI.generate({messages,signal});
    if (!generated.ok || typeof generated.text !== "string" || !generated.text.trim()) {
      return {ok:false,status:generated.status || "failed",code:generated.code || "EMPTY_MODEL_RESPONSE",providerId:generated.providerId ?? null};
    }
    const answer = generated.text.trim();
    const history = [
      ...session.messages,
      {role:"user",content:message},
      {role:"assistant",content:answer}
    ].slice(-this.maxHistoryMessages);
    this.sessions.set(sessionId,{messages:history,lastAccess:Date.now()});
    return {
      ok:true,status:"completed",sessionId,message:answer,
      providerId:generated.providerId,model:generated.model,usage:generated.usage ?? null
    };
  }

  getHistory(sessionId) {
    if (typeof sessionId !== "string" || !sessionId.trim()) throw new TypeError("sessionId is required");
    const session = this.sessions.get(sessionId.trim());
    if (!session) return [];
    session.lastAccess = Date.now();
    return session.messages.map(message => ({...message}));
  }

  clear(sessionId) {
    if (typeof sessionId !== "string" || !sessionId.trim()) throw new TypeError("sessionId is required");
    return this.sessions.delete(sessionId.trim());
  }

  clearAll() {
    const count = this.sessions.size;
    this.sessions.clear();
    return count;
  }

  listSessions() {
    return [...this.sessions.entries()].map(([sessionId,session]) => ({
      sessionId,messageCount:session.messages.length,lastAccess:session.lastAccess
    }));
  }
}

export default ModelProviderRouter;


const DEFAULT_LOCAL_MODEL="qwen2.5:3b";
const DEFAULT_LOCAL_BASE_URL="http://127.0.0.1:11434/v1";
export function resolveOpenMindRuntimeConfig(env=process.env){
 return {
  model:env.OPENMIND_MODEL?.trim()||DEFAULT_LOCAL_MODEL,
  baseURL:env.OPENMIND_BASE_URL?.trim()||DEFAULT_LOCAL_BASE_URL,
  apiKey:env.OPENMIND_API_KEY?.trim()||null,
  timeoutMs:Number(env.OPENMIND_TIMEOUT_MS||120000),
  maxTokens:Number(env.OPENMIND_MAX_TOKENS||2048)
 };
}
export async function createOpenMindRuntime({
 model,baseURL,apiKey=null,timeoutMs=120000,maxTokens=2048,
 fetchImpl=globalThis.fetch,registry=null,core=null
}={}){
 const [{createOpenMindMasterNetwork,AgentRegistry},{openMindCore}]=await Promise.all([
  import("../../agent_systems/registry.js"),
  import("../../core_systems/component_registry.js")
 ]);
 const selectedCore=core||openMindCore;
 const selectedRegistry=registry||AgentRegistry;
 const defaults=resolveOpenMindRuntimeConfig();
 const config={model:model||defaults.model,baseURL:baseURL||defaults.baseURL,apiKey,timeoutMs,maxTokens};
 const master=await createOpenMindMasterNetwork({
  registry:selectedRegistry,core:selectedCore,model:config.model,
  openAICompatible:{
   id:"openmind-local-model",baseURL:config.baseURL,model:config.model,
   apiKey:config.apiKey,timeoutMs:config.timeoutMs,maxTokens:config.maxTokens,fetchImpl
  }
 });
 return {
  master,core:selectedCore,registry:selectedRegistry,
  conversation:selectedCore.getService("generativeConversation"),
  generativeAI:selectedCore.getService("generativeAI"),
  config:{model:config.model,baseURL:config.baseURL,timeoutMs:config.timeoutMs,maxTokens:config.maxTokens}
 };
}
function printOpenMindCLIHelp(output=process.stdout){
 output.write([
  "OpenMind — local generative AI","",
  "Commands:",
  "  npm --prefix library run ai:status",
  "  npm --prefix library run ai:chat",
  "  npm --prefix library run ai:ask -- \"Câu hỏi của bạn\"",
  "  npm --prefix library run ai:plan -- \"Mục tiêu cần lập kế hoạch\"","",
  "Environment: OPENMIND_MODEL, OPENMIND_BASE_URL, OPENMIND_API_KEY, OPENMIND_TIMEOUT_MS, OPENMIND_MAX_TOKENS",
  "Default model: qwen2.5:3b at http://127.0.0.1:11434/v1",
  "Plans are validated drafts only; they do not execute agents."
 ].join("\n")+"\n");
}
export async function runOpenMindCLI(argv=process.argv.slice(2),{
 env=process.env,input=process.stdin,output=process.stdout,fetchImpl=globalThis.fetch,registry=null,core=null
}={}){
 const [command="help",...args]=argv;
 if(["help","--help","-h"].includes(command)){printOpenMindCLIHelp(output);return {ok:true,command:"help"};}
 const config=resolveOpenMindRuntimeConfig(env);
 if(command==="status"){
  const [{AgentRegistry,componentLoadReport},{openMindCore}]=await Promise.all([
   import("../../agent_systems/registry.js"),import("../../core_systems/component_registry.js")
  ]);
  const r=registry||AgentRegistry,c=core||openMindCore;
  output.write(JSON.stringify({
   model:config.model,endpoint:config.baseURL,agentCount:r.getAllAgentKeys().length,
   capabilityCount:r.listCapabilities().length,
   componentLoad:{loaded:componentLoadReport.loaded?.length??null,errors:componentLoadReport.errors?.length??null}
  },null,2)+"\n");
  return {ok:true,command:"status"};
 }
 if(!["chat","ask","plan"].includes(command)){
  output.write("Unknown command: "+command+"\n");printOpenMindCLIHelp(output);return {ok:false,code:"UNKNOWN_COMMAND"};
 }
 const runtime=await createOpenMindRuntime({...config,fetchImpl,registry,core});
 if(command==="plan"){
  const goalText=args.join(" ").trim();if(!goalText)throw Error("Provide a goal after --.");
  const plan=await runtime.master.plan({text:goalText});output.write(JSON.stringify(plan,null,2)+"\n");return plan;
 }
 if(command==="ask"){
  const message=args.join(" ").trim();if(!message)throw Error("Provide a question after --.");
  const result=await runtime.conversation.reply({sessionId:"openmind-cli-"+process.pid,message});
  output.write((result.ok?result.message:"OpenMind error: "+result.code)+"\n");return result;
 }
 output.write("OpenMind · "+runtime.config.model+"\nNhập /exit để kết thúc.\n");
 const terminal=createInterface({input,output}),sessionId="openmind-cli-"+process.pid;
 try{
  while(true){
   const line=await terminal.question("Bạn: "),message=line.trim();
   if(!message)continue;if(["/exit","/quit","exit"].includes(message.toLocaleLowerCase()))break;
   const result=await runtime.conversation.reply({sessionId,message});
   output.write((result.ok?"OpenMind: "+result.message:"OpenMind error: "+result.code)+"\n\n");
  }
 }finally{terminal.close();}
 return {ok:true,command:"chat"};
}
const directExecution=process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href;
if(directExecution){
 runOpenMindCLI().then(result=>{if(result?.ok===false)process.exitCode=1;}).catch(error=>{
  process.stderr.write("OpenMind CLI failed: "+(error?.message||String(error))+"\n");
  process.stderr.write("Check that the model server is running and the selected model is installed.\n");
  process.exitCode=1;
 });
}
