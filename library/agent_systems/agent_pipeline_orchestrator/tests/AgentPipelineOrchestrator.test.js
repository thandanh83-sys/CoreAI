import test from "node:test";
import assert from "node:assert/strict";
import {AgentPipelineOrchestrator} from "../index.js";
function registry(){
 const agents={a:async payload=>({answer:"A:"+payload.query,source:"a"})};
 return {detectIntent:text=>text.includes("go")?{intent:"task-a",agentKey:"a"}:null,
  dispatch:async(intent,payload,{agentKey}={})=>agents[agentKey||"a"]?agents[agentKey||"a"](payload):Promise.reject(Error("unsupported"))};
}
test("dispatches through detected registry and normalizes output",async()=>{
 const result=await new AgentPipelineOrchestrator({registry:registry()}).dispatch("go",{query:"hello"});
 assert.equal(result.ok,true);assert.equal(result.result.answer,"A:hello");
});
test("normalizes Vietnamese before a second intent-routing attempt",async()=>{
 const r={detectIntent:text=>text.includes("tim kiem")?{intent:"lookup",agentKey:"a"}:null,dispatch:async()=>({answer:"ok"})};
 assert.equal((await new AgentPipelineOrchestrator({registry:r}).dispatch("tìm kiếm dữ liệu")).ok,true);
});
test("returns explicit no-route result rather than inventing an agent",async()=>{
 const result=await new AgentPipelineOrchestrator({registry:registry()}).dispatch("unknown");assert.equal(result.ok,false);assert.equal(result.route,null);
});
test("runs sequential stages and passes named outputs to following stages",async()=>{
 const calls=[];const r={detectIntent:()=>null,dispatch:async(intent,payload)=>{calls.push([intent,payload.first?.answer]);return {answer:intent};}};
 const result=await new AgentPipelineOrchestrator({registry:r}).runPipeline([{intent:"one",outputKey:"first"},{intent:"two"}],{}, {mode:"sequential"});
 assert.equal(result.ok,true);assert.equal(calls[1][1],"one");
});
test("runs independent stages in parallel and isolates errors",async()=>{
 const r={detectIntent:()=>null,dispatch:async(intent)=>{if(intent==="bad")throw Error("failure");return {answer:intent};}};
 const result=await new AgentPipelineOrchestrator({registry:r}).runPipeline([{intent:"good"},{intent:"bad"}],{}, {mode:"parallel"});
 assert.equal(result.results[0].status,"fulfilled");assert.equal(result.results[1].status,"rejected");assert.equal(result.ok,false);
});
test("supports stop-on-error without losing pipeline shape",async()=>{
 const r={detectIntent:()=>null,dispatch:async(intent)=>{if(intent==="bad")throw Error("failure");return {answer:intent};}};
 const result=await new AgentPipelineOrchestrator({registry:r}).runPipeline([{intent:"bad"},{intent:"later"}],{}, {stopOnError:true});
 assert.deepEqual(result.results.map(x=>x.status),["rejected","skipped"]);
});