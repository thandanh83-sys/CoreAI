import {createOpenAICompatibleProvider} from "./openai-compatible-provider.js";

/** OpenAI-compatible adapter for the isolated, loopback-only Hybrid MoE server. */
export function createHybridMoEProvider({
  baseURL="http://127.0.0.1:8770/v1",
  model="openmind-om0-hybrid-moe",
  timeoutMs=120000,
  fetchImpl=globalThis.fetch,
  enabled=true,
  priority=20
}={}) {
  const parsed=new URL(baseURL);
  if(parsed.protocol!=="http:" || !["127.0.0.1","localhost","[::1]","::1"].includes(parsed.hostname) ||
     parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new TypeError("Hybrid MoE provider must use a loopback HTTP endpoint");
  }
  if(model!=="openmind-om0-hybrid-moe") throw new TypeError("Hybrid MoE model identity is fixed");
  const provider=createOpenAICompatibleProvider({
    id:"openmind-om0-hybrid-moe",
    baseURL:parsed.toString().replace(/\/$/,""),
    model,
    operations:["generate-text","generate-plan"],
    capabilities:["text-generation","structured-output","local-inference"],
    timeoutMs,
    maxTokens:2048,
    fetchImpl,
    enabled,
    priority
  });
  return Object.freeze({...provider});
}
export default createHybridMoEProvider;
