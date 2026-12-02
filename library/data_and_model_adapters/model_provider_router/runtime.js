import {createHybridMoEProvider} from "./hybrid-moe-provider.js";

const DEFAULT_LOCAL_MODEL="qwen2.5:3b";
const DEFAULT_LOCAL_BASE_URL="http://127.0.0.1:11434/v1";
const DEFAULT_HYBRID_BASE_URL="http://127.0.0.1:8770/v1";

export function resolveOpenMindRuntimeConfig(env=process.env){
 const hybridEnabled=env.OPENMIND_HYBRID_MOE==="true";
 return {
  model:hybridEnabled?"openmind-om0-hybrid-moe":(env.OPENMIND_MODEL?.trim()||DEFAULT_LOCAL_MODEL),
  baseURL:hybridEnabled?(env.OPENMIND_HYBRID_MOE_BASE_URL?.trim()||DEFAULT_HYBRID_BASE_URL):(env.OPENMIND_BASE_URL?.trim()||DEFAULT_LOCAL_BASE_URL),
  apiKey:env.OPENMIND_API_KEY?.trim()||null,
  timeoutMs:Number(env.OPENMIND_TIMEOUT_MS||120000),
  maxTokens:Number(env.OPENMIND_MAX_TOKENS||2048),
  hybridMoE:hybridEnabled
 };
}

export async function createOpenMindRuntime({
 model,baseURL,apiKey,timeoutMs,maxTokens,
 fetchImpl=globalThis.fetch,registry=null,core=null,hybridMoE=false,env=process.env
}={}){
 const [{createOpenMindMasterNetwork,AgentRegistry},{openMindCore}]=await Promise.all([
  import("../../agent_systems/registry.js"),
  import("../../core_systems/component_registry.js")
 ]);
 const selectedCore=core||openMindCore;
 const selectedRegistry=registry||AgentRegistry;
 const defaults=resolveOpenMindRuntimeConfig(env);
 const useHybrid=hybridMoE===true||defaults.hybridMoE;
 const selectedModel=useHybrid?"openmind-om0-hybrid-moe":(model||defaults.model);
 const selectedBaseURL=baseURL||(useHybrid
  ?(env.OPENMIND_HYBRID_MOE_BASE_URL?.trim()||DEFAULT_HYBRID_BASE_URL)
  :defaults.baseURL);
 const config={
  model:selectedModel,baseURL:selectedBaseURL,apiKey:apiKey??defaults.apiKey,
  timeoutMs:timeoutMs??defaults.timeoutMs,maxTokens:maxTokens??defaults.maxTokens,hybridMoE:useHybrid
 };
 const providerOptions=useHybrid
  ? {providers:[createHybridMoEProvider({baseURL:selectedBaseURL,timeoutMs:config.timeoutMs,fetchImpl})]}
  : {openAICompatible:{id:"openmind-local-model",baseURL:config.baseURL,model:config.model,apiKey:config.apiKey,timeoutMs:config.timeoutMs,maxTokens:config.maxTokens,fetchImpl}};
 const master=await createOpenMindMasterNetwork({
  registry:selectedRegistry,core:selectedCore,model:config.model,...providerOptions
 });
 return {
  master,core:selectedCore,registry:selectedRegistry,
  conversation:selectedCore.getService("generativeConversation"),
  generativeAI:selectedCore.getService("generativeAI"),
  config:{model:config.model,baseURL:config.baseURL,timeoutMs:config.timeoutMs,hybridMoE:config.hybridMoE}
 };
}
