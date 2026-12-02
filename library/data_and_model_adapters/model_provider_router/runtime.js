import {createHybridMoEProvider} from "./hybrid-moe-provider.js";
const DEFAULT_LOCAL_MODEL="openmind-om0";
const DEFAULT_LOCAL_BASE_URL="http://127.0.0.1:8765/v1";
const DEFAULT_HYBRID_BASE_URL="http://127.0.0.1:8770/v1";
const LOOPBACK_HOSTS=new Set(["localhost","127.0.0.1","::1","[::1]"]);
const PRIVATE_MODEL_HOSTS=new Set(["om0-model"]);
function requireNativeModelURL(value,fieldName){
 let parsed;try{parsed=new URL(value);}catch{throw new TypeError(fieldName+" must be a valid local HTTP URL");}
 if(parsed.protocol!=="http:"||(!LOOPBACK_HOSTS.has(parsed.hostname)&&!PRIVATE_MODEL_HOSTS.has(parsed.hostname))||parsed.username||parsed.password||parsed.search||parsed.hash)
  throw new TypeError(fieldName+" must target OpenMind loopback or its private om0-model service; remote model APIs are disabled");
 return parsed.toString().replace(/\/+$/,"");
}
export function resolveOpenMindRuntimeConfig(env=process.env){
 const hybridEnabled=env.OPENMIND_HYBRID_MOE==="true";
 const model=hybridEnabled?"openmind-om0-hybrid-moe":(env.OPENMIND_MODEL?.trim()||DEFAULT_LOCAL_MODEL);
 const configuredURL=hybridEnabled?(env.OPENMIND_HYBRID_MOE_BASE_URL?.trim()||DEFAULT_HYBRID_BASE_URL):(env.OPENMIND_BASE_URL?.trim()||DEFAULT_LOCAL_BASE_URL);
 if(env.OPENMIND_API_KEY?.trim())throw new Error("OPENMIND_API_KEY is disabled; third-party model API credentials are not used");
 const baseURL=requireNativeModelURL(configuredURL,hybridEnabled?"OPENMIND_HYBRID_MOE_BASE_URL":"OPENMIND_BASE_URL");
 const modelServerToken=env.OPENMIND_MODEL_SERVER_TOKEN?.trim()||null;
 if(new URL(baseURL).hostname==="om0-model"&&!modelServerToken)throw new Error("OPENMIND_MODEL_SERVER_TOKEN is required for the private OM-0 model service");
 return {model,baseURL,apiKey:modelServerToken,timeoutMs:Number(env.OPENMIND_TIMEOUT_MS||120000),maxTokens:Number(env.OPENMIND_MAX_TOKENS||2048),hybridMoE:hybridEnabled,backend:"openmind-native-local"};
}
export async function createOpenMindRuntime({model,baseURL,apiKey,timeoutMs,maxTokens,fetchImpl=globalThis.fetch,registry=null,core=null,hybridMoE=false,env=process.env}={}){
 const [{createOpenMindMasterNetwork,AgentRegistry},{openMindCore}]=await Promise.all([import("../../agent_systems/registry.js"),import("../../core_systems/component_registry.js")]);
 const selectedCore=core||openMindCore,selectedRegistry=registry||AgentRegistry,defaults=resolveOpenMindRuntimeConfig(env);
 const useHybrid=hybridMoE===true||defaults.hybridMoE,selectedModel=useHybrid?"openmind-om0-hybrid-moe":(model||defaults.model);
 const selectedBaseURL=requireNativeModelURL(baseURL||(useHybrid?(env.OPENMIND_HYBRID_MOE_BASE_URL?.trim()||DEFAULT_HYBRID_BASE_URL):defaults.baseURL),"model server URL");
 if(apiKey!==undefined&&apiKey!==null&&String(apiKey).trim()!==(defaults.apiKey||""))throw new Error("Only the host-managed OPENMIND_MODEL_SERVER_TOKEN is accepted by OpenMind native runtime");
 const config={model:selectedModel,baseURL:selectedBaseURL,apiKey:defaults.apiKey,timeoutMs:timeoutMs??defaults.timeoutMs,maxTokens:maxTokens??defaults.maxTokens,hybridMoE:useHybrid};
 const providerOptions=useHybrid?{providers:[createHybridMoEProvider({baseURL:selectedBaseURL,timeoutMs:config.timeoutMs,fetchImpl})]}:{openAICompatible:{id:"openmind-native-om0",baseURL:config.baseURL,model:config.model,apiKey:config.apiKey,timeoutMs:config.timeoutMs,maxTokens:config.maxTokens,fetchImpl}};
 const master=await createOpenMindMasterNetwork({registry:selectedRegistry,core:selectedCore,model:config.model,...providerOptions});
 return {master,core:selectedCore,registry:selectedRegistry,conversation:selectedCore.getService("generativeConversation"),generativeAI:selectedCore.getService("generativeAI"),config:{model:config.model,baseURL:config.baseURL,timeoutMs:config.timeoutMs,hybridMoE:config.hybridMoE,backend:"openmind-native-local"}};
}
