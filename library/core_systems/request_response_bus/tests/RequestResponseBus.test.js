import test from "node:test";
import assert from "node:assert/strict";
import {RequestResponseBus} from "../index.js";
function transportPair(){
 const left=new Set(),right=new Set();
 const a={send:message=>queueMicrotask(()=>{for(const listener of right)listener(structuredClone(message));}),subscribe:fn=>{left.add(fn);return()=>left.delete(fn);}};
 const b={send:message=>queueMicrotask(()=>{for(const listener of left)listener(structuredClone(message));}),subscribe:fn=>{right.add(fn);return()=>right.delete(fn);}};
 return [a,b];
}
test("correlates targeted request and response",async()=>{
 const [ta,tb]=transportPair(),a=new RequestResponseBus({transport:ta,nodeId:"a"}),b=new RequestResponseBus({transport:tb,nodeId:"b"});
 b.onRequest("sum",(data,{respond})=>respond(data.left+data.right));
 assert.equal(await a.request("sum",{left:2,right:3},{to:"b"}),5);a.close();b.close();
});
test("delivers typed events and supports unsubscribe",async()=>{
 const [ta,tb]=transportPair(),a=new RequestResponseBus({transport:ta,nodeId:"a"}),b=new RequestResponseBus({transport:tb,nodeId:"b"});
 let received=0;const off=b.subscribe("changed",value=>{received=value;});
 a.publish("changed",7,"b");await new Promise(resolve=>setImmediate(resolve));assert.equal(received,7);
 off();a.publish("changed",8,"b");await new Promise(resolve=>setImmediate(resolve));assert.equal(received,7);a.close();b.close();
});
test("resolves null after timeout and clears pending state",async()=>{
 const [ta,tb]=transportPair(),a=new RequestResponseBus({transport:ta,nodeId:"a"});
 assert.equal(await a.request("missing",{}, {timeoutMs:5}),null);assert.equal(a.stats().pendingRequests,0);a.close();
});
test("isolates a bad handler from other handlers",async()=>{
 const [ta,tb]=transportPair(),a=new RequestResponseBus({transport:ta,nodeId:"a"}),b=new RequestResponseBus({transport:tb,nodeId:"b"});
 let delivered=0;b.subscribe("event",()=>{throw Error("failure");});b.subscribe("event",()=>delivered++);
 a.publish("event",null,"b");await new Promise(resolve=>setImmediate(resolve));assert.equal(delivered,1);a.close();b.close();
});
test("validates transport and rejects use after close",()=>{
 assert.throws(()=>new RequestResponseBus(),TypeError);
 const [ta]=transportPair(),bus=new RequestResponseBus({transport:ta});bus.close();
 assert.throws(()=>bus.publish("x",1),/closed/);
});