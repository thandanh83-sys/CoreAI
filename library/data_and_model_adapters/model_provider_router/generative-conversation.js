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
    const registeredProviders = typeof generativeAI.router?.list === "function"
      ? generativeAI.router.list({enabledOnly: false})
      : null;
    this.localOnly = Array.isArray(registeredProviders) &&
      registeredProviders.length > 0 &&
      registeredProviders.every(provider =>
        provider?.localOnly === true &&
        provider?.transport === "native-stdio" &&
        Array.isArray(provider?.models) &&
        provider.models.length > 0 &&
        provider.models.every(model => model === "openmind-om0")
      );
    this.transport = this.localOnly ? "native-stdio" : "unverified";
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
