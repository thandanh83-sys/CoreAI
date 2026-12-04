import test from "node:test";
import assert from "node:assert/strict";
import {ConversationContextMemory} from "../index.js";
test("stores entity identifiers but not raw conversation text",()=>{
 const memory=new ConversationContextMemory();memory.rememberTurn({entities:[{id:"work:1"}],intent:"lookup"});
 const last=memory.lastTurn();assert.deepEqual(last.entities,["work:1"]);assert.equal(last.intent,"lookup");
 assert.deepEqual(Object.keys(last).sort(),["entities","intent","timestamp"]);assert.equal(memory.stats().persistent,false);
});
test("resolves configured Vietnamese pronoun references by whole token",()=>{
 const memory=new ConversationContextMemory();memory.rememberTurn({entities:["author:nguyen-du"]});
 assert.equal(memory.resolveContext("nói thêm về tác giả này").targetEntity,"author:nguyen-du");
 assert.equal(memory.resolveContext("đổi chủ đề"),null);
});
test("keeps a bounded rolling window",()=>{
 const memory=new ConversationContextMemory({maxTurns:2});
 memory.rememberTurn({entities:["a"]});memory.rememberTurn({entities:["b"]});memory.rememberTurn({entities:["c"]});
 assert.equal(memory.stats().turns,2);assert.equal(memory.resolveContext("nó").targetEntity,"c");
});
test("expires old references using an injected clock",()=>{
 let clock=1000;const memory=new ConversationContextMemory({ttlMs:100,now:()=>clock});
 memory.rememberTurn({entities:["a"]});clock=1200;assert.equal(memory.resolveContext("nó"),null);assert.equal(memory.stats().turns,0);
});
test("ignores empty turns and validates entity input",()=>{
 const memory=new ConversationContextMemory();assert.equal(memory.rememberTurn({entities:[]}),false);
 assert.throws(()=>memory.rememberTurn({entities:"not-array"}),TypeError);
});