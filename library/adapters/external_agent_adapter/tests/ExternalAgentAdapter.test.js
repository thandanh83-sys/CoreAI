import test from "node:test";
import assert from "node:assert/strict";
import {ExternalAgentAdapter} from "../index.js";
const principal={id:"user-a",scopeId:"workspace-a"};
function adapter(overrides={}){
 return new ExternalAgentAdapter({
  targets:[{id:"research-agent",providerId:"provider-a",capabilities:["summarize"]}],
  authorize:async()=>true,
  transport:async({envelope})=>({requestId:envelope.requestId,status:"completed",output:{summary:"result"}}),
  ...overrides
 });
}
test("routes a validated request through an injected transport",async()=>{
 const result=await adapter().invoke({targetId:"research-agent",requestId:"request-1",scopeId:"workspace-a",principal,capability:"summarize",input:{text:"source"}});
 assert.equal(result.ok,true);assert.equal(result.output.summary,"result");
});
test("denies unregistered targets and capabilities",async()=>{
 const result=await adapter().invoke({targetId:"unknown",requestId:"request-1",scopeId:"workspace-a",principal,capability:"summarize"});
 assert.equal(result.code,"EXTERNAL_CAPABILITY_NOT_ALLOWLISTED");
});
test("requires a principal bound to the requested scope",async()=>{
 const result=await adapter().invoke({targetId:"research-agent",requestId:"request-1",scopeId:"workspace-b",principal,capability:"summarize"});
 assert.equal(result.code,"TRUSTED_PRINCIPAL_SCOPE_REQUIRED");
});
test("denies calls when host authorization is absent or fails",async()=>{
 const result=await adapter({authorize:async()=>{throw new Error("denied");}}).invoke({
  targetId:"research-agent",requestId:"request-1",scopeId:"workspace-a",principal,capability:"summarize"
 });
 assert.equal(result.code,"EXTERNAL_CALL_NOT_AUTHORIZED");
});
test("rejects sensitive input fields and oversized payloads",async()=>{
 const a=adapter();
 assert.equal((await a.invoke({targetId:"research-agent",requestId:"request-1",scopeId:"workspace-a",principal,capability:"summarize",input:{api_key:"secret"}})).code,"INVALID_OR_SENSITIVE_INPUT");
 const small=adapter({maxInputBytes:2});
 assert.equal((await small.invoke({targetId:"research-agent",requestId:"request-2",scopeId:"workspace-a",principal,capability:"summarize",input:{x:"long"}})).code,"INPUT_LIMIT_EXCEEDED");
});
test("normalizes transport errors and rejects mismatched responses",async()=>{
 const failed=adapter({transport:async()=>{throw new Error("private transport details");}});
 assert.equal((await failed.invoke({targetId:"research-agent",requestId:"request-1",scopeId:"workspace-a",principal,capability:"summarize"})).code,"EXTERNAL_TRANSPORT_FAILED");
 const mismatched=adapter({transport:async()=>({requestId:"other",status:"completed",output:{}})});
 assert.equal((await mismatched.invoke({targetId:"research-agent",requestId:"request-1",scopeId:"workspace-a",principal,capability:"summarize"})).code,"INVALID_EXTERNAL_RESPONSE");
});
test("requires injected transport and authorization and blocks cancelled requests",async()=>{
 assert.throws(()=>new ExternalAgentAdapter(),/transport/);
 const a=adapter();
 const result=await a.invoke({targetId:"research-agent",requestId:"request-1",scopeId:"workspace-a",principal,capability:"summarize",signal:{aborted:true}});
 assert.equal(result.code,"REQUEST_CANCELLED");
});
