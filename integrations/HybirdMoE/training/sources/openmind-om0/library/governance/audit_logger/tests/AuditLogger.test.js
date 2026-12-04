import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {AuditLogger} from "../index.js";
async function fixture(options={}){
 const root=await mkdtemp(join(tmpdir(),"coreai-audit-"));
 const logger=new AuditLogger({filePath:join(root,"audit.json"),clock:()=>new Date("2026-11-29T10:00:00.000Z"),...options});
 return {root,logger,cleanup:()=>rm(root,{recursive:true,force:true})};
}
const event=(eventId,overrides={})=>({
 eventId,scopeId:"workspace-a",actorId:"agent-a",eventType:"capability-check",
 actionId:"action-a",capability:"read-notes",decision:"allowed",reasonCode:"policy-match",...overrides
});
test("appends structured events and verifies hash chain",async()=>{
 const f=await fixture();try{
  await f.logger.record(event("event-1"));await f.logger.record(event("event-2",{decision:"denied",reasonCode:"no-allow-rule"}));
  const result=await f.logger.verify();assert.equal(result.valid,true);assert.equal(result.count,2);assert.notEqual(result.headHash,"GENESIS");
 }finally{await f.cleanup();}
});
test("filters events by scope",async()=>{
 const f=await fixture();try{
  await f.logger.record(event("event-1"));await f.logger.record(event("event-2",{scopeId:"workspace-b"}));
  const list=await f.logger.list({scopeId:"workspace-a"});assert.equal(list.length,1);assert.equal(list[0].eventId,"event-1");
 }finally{await f.cleanup();}
});
test("rejects raw payload and unsupported fields",async()=>{
 const f=await fixture();try{await assert.rejects(f.logger.record({...event("event-1"),payload:"private"}),/unsupported audit field/);}finally{await f.cleanup();}
});
test("rejects duplicate IDs and invalid decisions",async()=>{
 const f=await fixture();try{
  await f.logger.record(event("event-1"));
  await assert.rejects(f.logger.record(event("event-1")),/already exists/);
  await assert.rejects(f.logger.record(event("event-2",{decision:"maybe"})),/unsupported/);
 }finally{await f.cleanup();}
});
test("serializes concurrent appends",async()=>{
 const f=await fixture();try{
  await Promise.all(Array.from({length:12},(_,i)=>f.logger.record(event("event-"+i))));
  assert.equal((await f.logger.verify()).count,12);
 }finally{await f.cleanup();}
});
test("fails at capacity rather than silently deleting audit history",async()=>{
 const f=await fixture({maxEvents:1});try{
  await f.logger.record(event("event-1"));
  await assert.rejects(f.logger.record(event("event-2")),/capacity reached/);
 }finally{await f.cleanup();}
});

test("binds approved plan digest and approval reference into the local audit hash chain",async()=>{
 const f=await fixture();try{
  await f.logger.record(event("event-approved",{planDigest:"a".repeat(64),approvalId:"approval-1"}));
  const result=await f.logger.verify();assert.equal(result.valid,true);
  const list=await f.logger.list({scopeId:"workspace-a"});
  assert.equal(list[0].planDigest,"a".repeat(64));
  assert.equal(list[0].approvalId,"approval-1");
  await assert.rejects(f.logger.record(event("event-bad",{planDigest:"not-a-digest"})),/SHA-256/);
 }finally{await f.cleanup();}
});

test("hashes request correlation metadata and exposes a verified local health check",async()=>{
 const f=await fixture();try{
  await f.logger.record(event("event-correlated",{requestId:"request-123"}));
  const listed=await f.logger.list({scopeId:"workspace-a"});
  assert.equal(listed[0].requestId,"request-123");
  const health=await f.logger.healthCheck();
  assert.equal(health.ok,true);
  assert.equal(health.count,1);
 }finally{await f.cleanup();}
});
