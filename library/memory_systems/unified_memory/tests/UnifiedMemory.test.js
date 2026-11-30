import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {UnifiedMemory} from "../index.js";
async function fixture(options={}){
 const root=await mkdtemp(join(tmpdir(),"coreai-unified-memory-"));
 const memory=new UnifiedMemory({filePath:join(root,"memory.json"),clock:()=>new Date("2026-11-29T10:00:00.000Z"),...options});
 return {root,memory,cleanup:()=>rm(root,{recursive:true,force:true})};
}
const fact=(id,overrides={})=>({id,subject:"project-coreai",predicate:"uses-runtime",value:"nodejs",sourceId:"architecture-doc",confidence:0.9,...overrides});
test("stores scoped facts with source provenance",async()=>{
 const f=await fixture();try{
  await f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-1")});
  const found=await f.memory.getFact("fact-1",{scopeId:"workspace-a"});
  assert.equal(found.status,"active");assert.equal(found.sourceId,"architecture-doc");assert.equal(found.confidence,0.9);
 }finally{await f.cleanup();}
});
test("filters facts by scope, subject and predicate",async()=>{
 const f=await fixture();try{
  await f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-a")});
  await f.memory.addFact({scopeId:"workspace-b",actorId:"owner-b",fact:fact("fact-b",{value:"python"})});
  assert.equal((await f.memory.query({scopeId:"workspace-a"})).length,1);
  assert.equal((await f.memory.getFact("fact-b",{scopeId:"workspace-a"})),null);
 }finally{await f.cleanup();}
});
test("retracts facts non-destructively and preserves history",async()=>{
 const f=await fixture();try{
  await f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-1")});
  await f.memory.retractFact("fact-1",{scopeId:"workspace-a",actorId:"owner-a"});
  assert.equal(await f.memory.getFact("fact-1",{scopeId:"workspace-a"}).then(x=>x.status),"retracted");
  assert.equal((await f.memory.query({scopeId:"workspace-a"})).length,0);
  assert.equal((await f.memory.query({scopeId:"workspace-a",status:"all"})).length,1);
 }finally{await f.cleanup();}
});
test("supersedes a fact without overwriting its original value",async()=>{
 const f=await fixture();try{
  await f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-old")});
  await f.memory.supersedeFact("fact-old",{scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-new",{value:"node-20"})});
  assert.equal((await f.memory.getFact("fact-old",{scopeId:"workspace-a"})).status,"superseded");
  assert.equal((await f.memory.getFact("fact-old",{scopeId:"workspace-a"})).value,"nodejs");
  assert.equal((await f.memory.getFact("fact-new",{scopeId:"workspace-a"})).value,"node-20");
 }finally{await f.cleanup();}
});
test("exports active facts as a provenance-carrying knowledge graph",async()=>{
 const f=await fixture();try{
  await f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-1")});
  const edges=await f.memory.exportGraph({scopeId:"workspace-a"});
  assert.equal(edges.length,1);assert.equal(edges[0].from,"project-coreai");assert.equal(edges[0].source,"architecture-doc");
 }finally{await f.cleanup();}
});
test("rejects unknown fields, missing provenance and invalid confidence",async()=>{
 const f=await fixture();try{
  await assert.rejects(f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:{...fact("fact-1"),prompt:"raw"}}),/unsupported fact field/);
  await assert.rejects(f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-2",{confidence:2})}),/between 0 and 1/);
 }finally{await f.cleanup();}
});
test("prevents duplicate IDs and invalid scope transitions",async()=>{
 const f=await fixture();try{
  await f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-1")});
  await assert.rejects(f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-1")}),/already exists/);
  const crossScope = await f.memory.retractFact("fact-1",{scopeId:"workspace-b",actorId:"owner-b"});
  assert.equal(crossScope.retracted,false);
 }finally{await f.cleanup();}
});
test("serializes concurrent appends and enforces bounded history",async()=>{
 const f=await fixture({maxEvents:3});try{
  await Promise.all([1,2,3].map(i=>f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-"+i)})));
  assert.equal((await f.memory.stats({scopeId:"workspace-a"})).active,3);
  await assert.rejects(f.memory.addFact({scopeId:"workspace-a",actorId:"owner-a",fact:fact("fact-4")}),/capacity reached/);
 }finally{await f.cleanup();}
});


test("rejects a persisted self-supersede event instead of accepting corrupted history",async()=>{
 const f=await fixture();try{
  const recordedAt="2026-11-29T10:00:00.000Z";
  const original=fact("fact-1");
  const events=[
   {eventId:"event-assert",type:"assert",scopeId:"workspace-a",actorId:"owner-a",factId:"fact-1",reasonCode:"fact-recorded",recordedAt,fact:{...original,scopeId:"workspace-a",recordedAt}},
   {eventId:"event-self-supersede",type:"supersede",scopeId:"workspace-a",actorId:"owner-a",factId:"fact-1",reasonCode:"fact-updated",recordedAt,replacementFactId:"fact-1"}
  ];
  await writeFile(join(f.root,"memory.json"),JSON.stringify({schemaVersion:1,data:{events}}),"utf8");
  await assert.rejects(f.memory.getFact("fact-1",{scopeId:"workspace-a"}),/unreadable/);
 }finally{await f.cleanup();}
});

test("rejects duplicate event IDs in persisted memory history",async()=>{
 const f=await fixture();try{
  const recordedAt="2026-11-29T10:00:00.000Z";
  const makeEvent=id=>({eventId:"event-duplicate",type:"assert",scopeId:"workspace-a",actorId:"owner-a",factId:id,reasonCode:"fact-recorded",recordedAt,fact:{...fact(id),scopeId:"workspace-a",recordedAt}});
  await writeFile(join(f.root,"memory.json"),JSON.stringify({schemaVersion:1,data:{events:[makeEvent("fact-1"),makeEvent("fact-2")]}}),"utf8");
  await assert.rejects(f.memory.getFact("fact-1",{scopeId:"workspace-a"}),/unreadable/);
 }finally{await f.cleanup();}
});
