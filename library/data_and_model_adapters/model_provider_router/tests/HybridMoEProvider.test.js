import test from "node:test";
import assert from "node:assert/strict";
import {ModelProviderRouter} from "../router.js";
import {createHybridMoEProvider} from "../hybrid-moe-provider.js";

test("Hybrid MoE provider is loopback-only and has a fixed model identity",()=>{
  assert.throws(()=>createHybridMoEProvider({baseURL:"https://example.com/v1"}),/loopback/);
  assert.throws(()=>createHybridMoEProvider({model:"other-model"}),/identity is fixed/);
});

test("Hybrid MoE provider registers and routes generation through the router",async()=>{
  let request;
  const provider=createHybridMoEProvider({fetchImpl:async(url,init)=>{
    request={url,body:JSON.parse(init.body)};
    return {ok:true,json:async()=>({model:"openmind-hybrid-moe",choices:[{message:{content:"Xin chào"},finish_reason:"stop"}],usage:{prompt_tokens:2,completion_tokens:2}})};
  }});
  const router=new ModelProviderRouter({providers:[provider]});
  const result=await router.invoke({prompt:"Hello",systemPrompt:"Reply Vietnamese"},{operation:"generate-text",model:"openmind-hybrid-moe",requiredCapabilities:["text-generation"]});
  assert.equal(result.ok,true); assert.equal(result.providerId,"openmind-hybrid-moe");
  assert.equal(result.result.text,"Xin chào"); assert.equal(request.url,"http://127.0.0.1:8770/v1/chat/completions");
  assert.equal(request.body.model,"openmind-hybrid-moe");
});

test("Hybrid MoE provider health check reports the registered model",async()=>{
 const provider=createHybridMoEProvider({fetchImpl:async()=>({ok:true,json:async()=>({data:[{id:"openmind-hybrid-moe"}]})})});
 const result=await provider.healthCheck();
 assert.equal(result.ok,true); assert.equal(result.modelAvailable,true);
});
