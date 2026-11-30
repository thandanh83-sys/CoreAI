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
