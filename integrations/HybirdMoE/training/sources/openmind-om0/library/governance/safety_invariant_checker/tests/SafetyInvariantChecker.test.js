import test from "node:test";
import assert from "node:assert/strict";
import {SafetyInvariantChecker} from "../index.js";
test("accepts read-only action within bounds",()=>{
 const result=new SafetyInvariantChecker().check({capabilities:["read-notes"],actions:[{id:"read-1",capability:"read-notes",effect:"read"}],payloadBytes:100});
 assert.equal(result.allowed,true);assert.equal(result.code,"INVARIANTS_SATISFIED");
});
test("denies dangerous capabilities by default",()=>{
 assert.equal(new SafetyInvariantChecker().check({capabilities:["shell-exec"]}).code,"DENIED_CAPABILITY");
});
test("requires verified approval for writes",()=>{
 const checker=new SafetyInvariantChecker(),action={id:"write-1",capability:"write-report",effect:"write"};
 assert.equal(checker.check({capabilities:["write-report"],actions:[action]}).code,"WRITE_APPROVAL_REQUIRED");
 assert.equal(checker.check({capabilities:["write-report"],actions:[action],approvalVerified:true}).allowed,true);
});
test("requires network host to match explicit allowlist",()=>{
 const checker=new SafetyInvariantChecker({allowedNetworkHosts:["api.example.com"]});
 const base={capabilities:["fetch-report"]};
 assert.equal(checker.check({...base,actions:[{id:"net-1",capability:"fetch-report",effect:"network",host:"api.example.com"}]}).allowed,true);
 assert.equal(checker.check({...base,actions:[{id:"net-2",capability:"fetch-report",effect:"network",host:"evil.example"}]}).code,"NETWORK_HOST_NOT_ALLOWLISTED");
});
test("rejects undeclared capabilities in action metadata",()=>{
 assert.equal(new SafetyInvariantChecker().check({capabilities:["read-notes"],actions:[{id:"act-1",capability:"write-files",effect:"read"}]}).code,"INVALID_ACTION_METADATA");
});
test("enforces request and capability bounds",()=>{
 const checker=new SafetyInvariantChecker({maxPayloadBytes:10,maxCapabilities:1});
 assert.equal(checker.check({capabilities:["read"],payloadBytes:11}).code,"PAYLOAD_LIMIT_EXCEEDED");
 assert.equal(checker.check({capabilities:["read","write"]}).code,"INVALID_CAPABILITIES");
});
test("rejects malformed constructor values and request",()=>{
 assert.throws(()=>new SafetyInvariantChecker({allowedNetworkHosts:["https://example.com"]}));
 const checker=new SafetyInvariantChecker();
 assert.equal(checker.check(null).code,"INVALID_REQUEST");
 assert.equal(checker.check({capabilities:[]}).code,"INVALID_CAPABILITIES");
});
