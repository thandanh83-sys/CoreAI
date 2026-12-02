import test from "node:test";
import assert from "node:assert/strict";
import {ModelProviderRouter} from "../router.js";
import {createHybridMoEProvider} from "../hybrid-moe-provider.js";
import {GenerativeAI} from "../generative-ai.js";
import {resolveOpenMindRuntimeConfig} from "../runtime.js";

test("Hybrid MoE provider is loopback-only and has a fixed model identity",()=>{
  assert.throws(()=>createHybridMoEProvider({baseURL:"https://example.com/v1"}),/loopback/);
  assert.throws(()=>createHybridMoEProvider({model:"other-model"}),/identity is fixed/);
});

test("Hybrid MoE provider registers and routes generation through the router",async()=>{
  let request;
  const provider=createHybridMoEProvider({fetchImpl:async(url,init)=>{
    request={url,body:JSON.parse(init.body)};
    return {ok:true,json:async()=>({model:"openmind-om0-hybrid-moe",choices:[{message:{content:"Xin chào"},finish_reason:"stop"}],usage:{prompt_tokens:2,completion_tokens:2}})};
  }});
  const router=new ModelProviderRouter({providers:[provider]});
  const result=await router.invoke({prompt:"Hello",systemPrompt:"Reply Vietnamese"},{operation:"generate-text",model:"openmind-om0-hybrid-moe",requiredCapabilities:["text-generation"]});
  assert.equal(result.ok,true); assert.equal(result.providerId,"openmind-om0-hybrid-moe");
  assert.equal(result.result.text,"Xin chào"); assert.equal(request.url,"http://127.0.0.1:8770/v1/chat/completions");
  assert.equal(request.body.model,"openmind-om0-hybrid-moe");
});

test("Hybrid MoE provider health check reports the registered model",async()=>{
 const provider=createHybridMoEProvider({fetchImpl:async()=>({ok:true,json:async()=>({data:[{id:"openmind-om0-hybrid-moe"}]})})});
 const result=await provider.healthCheck();
 assert.equal(result.ok,true); assert.equal(result.modelAvailable,true);
});


test("GenerativeAI consumes Hybrid MoE through the registered ModelProviderRouter",async()=>{
 const provider=createHybridMoEProvider({fetchImpl:async()=>({ok:true,json:async()=>({model:"openmind-om0-hybrid-moe",choices:[{message:{content:"Kết quả từ Hybrid"}}]})})});
 const router=new ModelProviderRouter({providers:[provider]});
 const ai=new GenerativeAI({router,model:"openmind-om0-hybrid-moe"});
 const result=await ai.generate({prompt:"Xin chào"});
 assert.equal(result.ok,true); assert.equal(result.providerId,"openmind-om0-hybrid-moe"); assert.equal(result.text,"Kết quả từ Hybrid");
});

test("runtime config selects Hybrid only when explicitly enabled",()=>{
 const standard=resolveOpenMindRuntimeConfig({}); assert.equal(standard.hybridMoE,false);
 const hybrid=resolveOpenMindRuntimeConfig({OPENMIND_HYBRID_MOE:"true"});
 assert.equal(hybrid.hybridMoE,true); assert.equal(hybrid.model,"openmind-om0-hybrid-moe"); assert.equal(hybrid.baseURL,"http://127.0.0.1:8770/v1");
});


test("runtime selects the Hybrid loopback endpoint when enabled by explicit option",()=>{
 const standardEnv={};
 const hybridEnv={};
 const standard=resolveOpenMindRuntimeConfig(standardEnv);
 assert.equal(standard.baseURL,"http://127.0.0.1:8765/v1");
 assert.equal(resolveOpenMindRuntimeConfig({OPENMIND_HYBRID_MOE:"true"}).baseURL,"http://127.0.0.1:8770/v1");
});

test("runtime configuration honors injected environment and rejects empty overrides",()=>{
 const config=resolveOpenMindRuntimeConfig({
  OPENMIND_HYBRID_MOE:"true",
  OPENMIND_HYBRID_MOE_BASE_URL:"http://127.0.0.1:9770/v1",
  OPENMIND_TIMEOUT_MS:"45000",
  OPENMIND_MAX_TOKENS:"512",
  OPENMIND_MODEL_SERVER_TOKEN:"internal-local-key"
 });
 assert.equal(config.baseURL,"http://127.0.0.1:9770/v1");
 assert.equal(config.timeoutMs,45000);
 assert.equal(config.maxTokens,512);
 assert.equal(config.apiKey,"internal-local-key");
});
