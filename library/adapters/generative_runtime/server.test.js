import test from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {createGenerativeApiServer} from "./server.js";
import {FederatedHttpTransportHub} from "../../core_systems/identity_message_bus.js";

test("generative API exposes authenticated federated ingress without user authentication", async () => {
 const secret="integration-test-secret-long-enough-for-hmac-256";
 let received=null;
 let deliver;
 const messageReceived=new Promise(resolve=>{deliver=resolve;});
 const serverBHub=new FederatedHttpTransportHub({
  nodeId:"server-b",
  peers:[{id:"server-a",url:"https://server-a.example/internal/federation/messages",secret,participantIds:["agent:a"]}]
 });
 const b=serverBHub.connect("agent:b");
 b.subscribe(message=>{received=message;deliver(message);});
 const runtime={
  handle:async()=>({ok:true}),
  core:{getService:name=>name==="federatedHttpTransportHub"?serverBHub:null}
 };
 let userAuthenticationCalled=false;
 const hostAdapter={
  authenticate:async()=>{userAuthenticationCalled=true;throw new Error("user auth must not be used for peer HMAC ingress");},
  checkReady:async()=>({ready:true})
 };
 const server=createGenerativeApiServer({runtime,hostAdapter});
 server.listen(0,"127.0.0.1");
 await once(server,"listening");
 const address=server.address();
 const serverAHub=new FederatedHttpTransportHub({
  nodeId:"server-a",
  peers:[{id:"server-b",url:"https://server-b.example/internal/federation/messages",secret,participantIds:["agent:b"]}],
  fetchImpl:async(_url,init)=>fetch(`http://127.0.0.1:${address.port}/internal/federation/messages`,init)
 });
 const a=serverAHub.connect("agent:a");
 try {
  a.send({kind:"event",type:"agent.broadcast",from:"agent:a",to:"agent:b",data:{task:"coordinate"},requestId:"server-ingress-test"});
  const delivered=await Promise.race([
   messageReceived,
   new Promise((_,reject)=>setTimeout(()=>reject(new Error("federated event was not delivered")),2000))
  ]);
  assert.equal(delivered.data.task,"coordinate");
  assert.equal(delivered.from,"agent:a");
  assert.equal(userAuthenticationCalled,false);
  const methodResponse=await fetch(`http://127.0.0.1:${address.port}/internal/federation/messages`);
  assert.equal(methodResponse.status,405);
 } finally {
  a.close();b.close();serverAHub.close();serverBHub.close();
  await new Promise(resolve=>server.close(resolve));
 }
});
