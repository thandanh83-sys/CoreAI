import test from "node:test";
import assert from "node:assert/strict";
import {createOpenMindGatewayServer} from "../gateway/server.js";

const token="gateway-test-token-0123456789-abcdef";
function provider(){return {invoke:async({request,model})=>({text:"reply:"+request.messages[0].content,model,finishReason:"stop"})};}
async function withServer(options,run){
  const gateway=createOpenMindGatewayServer({gatewayApiKey:token,upstreamModel:"local-model",provider:provider(),...options});
  const address=await gateway.listen();
  try{return await run("http://127.0.0.1:"+address.port);}
  finally{await gateway.close();}
}
test("serves authenticated OpenAI-compatible model and chat endpoints",async()=>{
 await withServer({},async base=>{
  const models=await fetch(base+"/v1/models",{headers:{authorization:"Bearer "+token}});
  assert.equal(models.status,200);assert.equal((await models.json()).data[0].id,"local-model");
  const response=await fetch(base+"/v1/chat/completions",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({model:"local-model",messages:[{role:"user",content:"hello"}]})});
  const data=await response.json();assert.equal(response.status,200);assert.equal(data.choices[0].message.content,"reply:hello");
 });
});
test("rejects missing credentials, unlisted models, streaming and unknown routes",async()=>{
 await withServer({},async base=>{
  assert.equal((await fetch(base+"/v1/models")).status,401);
  const headers={authorization:"Bearer "+token,"content-type":"application/json"};
  assert.equal((await fetch(base+"/v1/chat/completions",{method:"POST",headers,body:JSON.stringify({model:"other",messages:[{role:"user",content:"x"}]})})).status,400);
  assert.equal((await fetch(base+"/v1/chat/completions",{method:"POST",headers,body:JSON.stringify({stream:true,messages:[{role:"user",content:"x"}]})})).status,400);
  assert.equal((await fetch(base+"/anything",{headers:{authorization:"Bearer "+token}})).status,404);
 });
});
test("refuses open proxy targets and requires a strong caller key",()=>{
 assert.throws(()=>createOpenMindGatewayServer({gatewayApiKey:"weak",upstreamModel:"m",provider:provider()}),/32 characters/);
 assert.throws(()=>createOpenMindGatewayServer({gatewayApiKey:token,upstreamBaseURL:"https://attacker.example/v1",upstreamAllowlist:["https://trusted.example"],upstreamModel:"m",provider:provider()}),/not allowlisted/);
});
test("enforces a bounded request body",async()=>{
 await withServer({maxBodyBytes:1024},async base=>{
  const response=await fetch(base+"/v1/chat/completions",{method:"POST",headers:{authorization:"Bearer "+token,"content-type":"application/json"},body:JSON.stringify({messages:[{role:"user",content:"x".repeat(2048)}]})});
  assert.equal(response.status,413);
 });
});
