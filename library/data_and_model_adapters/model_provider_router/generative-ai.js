import { isRecord, normalizeStringArray } from "./utils.js";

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
