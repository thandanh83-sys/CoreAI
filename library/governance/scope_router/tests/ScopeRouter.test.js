import test from "node:test";
import assert from "node:assert/strict";
import {ScopeRouter} from "../index.js";
const principal={id:"agent-a",scopeId:"workspace-a"};
const rules=[
 {id:"allow-read",scopeId:"workspace-a",principals:["agent-a"],intents:["research"],capabilities:["read-notes"],effect:"allow"},
 {id:"allow-search",scopeId:"workspace-a",principals:["agent-a"],intents:["research"],capabilities:["search-notes"],effect:"allow"},
 {id:"deny-secret",scopeId:"workspace-a",principals:["agent-a"],capabilities:["read-secrets"],effect:"deny"}
];
test("allows only capabilities with a matching allow rule",()=>{
 const result=new ScopeRouter({rules}).route({principal,scopeId:"workspace-a",intent:"research",capabilities:["read-notes","search-notes"]});
 assert.equal(result.allowed,true);assert.equal(result.decisions.length,2);
});
test("denies cross-scope access",()=>{
 assert.equal(new ScopeRouter({rules}).route({principal,scopeId:"workspace-b",intent:"research",capabilities:["read-notes"]}).code,"SCOPE_MISMATCH");
});
test("explicit deny overrides allow",()=>{
 const router=new ScopeRouter({rules:[...rules,{id:"allow-secret",scopeId:"workspace-a",principals:["agent-a"],capabilities:["read-secrets"],effect:"allow"}]});
 assert.equal(router.route({principal,scopeId:"workspace-a",intent:"research",capabilities:["read-secrets"]}).code,"CAPABILITY_EXPLICITLY_DENIED");
});
test("defaults to deny for missing rule or intent",()=>{
 const router=new ScopeRouter({rules});
 assert.equal(router.route({principal,scopeId:"workspace-a",intent:"research",capabilities:["write-notes"]}).allowed,false);
 assert.equal(router.route({principal,scopeId:"workspace-a",intent:"other",capabilities:["read-notes"]}).code,"NO_MATCHING_ALLOW_RULE");
});
test("requires authenticated principal with explicit scope",()=>{
 const router=new ScopeRouter({rules});
 assert.equal(router.route({scopeId:"workspace-a",intent:"research",capabilities:["read-notes"]}).code,"TRUSTED_PRINCIPAL_REQUIRED");
 assert.equal(router.route({principal:{id:"agent-a"},scopeId:"workspace-a",intent:"research",capabilities:["read-notes"]}).code,"PRINCIPAL_SCOPE_REQUIRED");
});
test("rejects malformed and duplicate rules",()=>{
 assert.throws(()=>new ScopeRouter({rules:[{id:"x",scopeId:"workspace-a",principals:[],effect:"allow"}]}));
 assert.throws(()=>new ScopeRouter({rules:[rules[0],rules[0]]}),/unique/);
});
