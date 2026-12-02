import test from "node:test";
import assert from "node:assert/strict";
import {McpToolBridge} from "../index.js";

const principal={type:"user",id:"user-1",tenantId:"tenant-1"};

test("discovery only exposes explicitly allowlisted tools with local policies",async()=>{
 const bridge=new McpToolBridge({
  transport:{listTools:async()=>[{name:"read_file",description:"Read a file"},{name:"delete_file",description:"Delete"},{name:"unreviewed",description:"Unknown"}],callTool:async()=>({})},
  authorize:async()=>true,allowedTools:["read_file","delete_file"],
  policies:{read_file:{effect:"read",inputSchema:{type:"object",properties:{path:{type:"string",maxLength:1024}},required:["path"],additionalProperties:false}},delete_file:{effect:"write",inputSchema:{type:"object",properties:{path:{type:"string",maxLength:1024}},required:["path"],additionalProperties:false}}}
 });
 const result=await bridge.discover({principal,scopeId:"tenant-1",requestId:"discover-request-123"});
 assert.deepEqual(result.tools.map(item=>item.name),["read_file","delete_file"]);
 assert.equal(result.tools[1].approvalRequired,true);
});

test("read calls are authorized and write calls fail closed without approval verifier",async()=>{
 let calls=0;
 const bridge=new McpToolBridge({
  transport:{listTools:async()=>[],callTool:async()=>{calls++;return {content:[{type:"text",text:"ok"}]};}},
  authorize:async()=>true,allowedTools:["read_file","delete_file"],
  policies:{read_file:{effect:"read",inputSchema:{type:"object",properties:{path:{type:"string",maxLength:1024}},required:["path"],additionalProperties:false}},delete_file:{effect:"write",inputSchema:{type:"object",properties:{path:{type:"string",maxLength:1024}},required:["path"],additionalProperties:false}}}
 });
 const read=await bridge.call({name:"read_file",arguments:{path:"README.md"},principal,scopeId:"tenant-1",requestId:"req-12345678"});
 assert.equal(read.ok,true);
 const write=await bridge.call({name:"delete_file",arguments:{path:"README.md"},principal,scopeId:"tenant-1",requestId:"req-12345678"});
 assert.equal(write.code,"MCP_APPROVAL_VERIFIER_UNAVAILABLE");
 assert.equal(calls,1);
});

test("write call requires explicit approval and authorization; unknown tools are denied",async()=>{
 let approved=false;
 const bridge=new McpToolBridge({
  transport:{listTools:async()=>[],callTool:async()=>({ok:true})},
  authorize:async()=>true,verifyApproval:async()=>approved,
  allowedTools:["write_file"],policies:{write_file:{effect:"write",inputSchema:{type:"object",properties:{path:{type:"string",maxLength:1024}},required:["path"],additionalProperties:false}}}
 });
 const input={name:"write_file",arguments:{path:"note.txt"},principal,scopeId:"tenant-1",requestId:"req-12345678"};
 assert.equal((await bridge.call(input)).code,"MCP_APPROVAL_REQUIRED");
 approved=true;
 assert.equal((await bridge.call(input)).ok,true);
 assert.equal((await bridge.call({...input,name:"run_shell"})).code,"MCP_TOOL_NOT_ALLOWLISTED");
});

test("denies unauthorized MCP calls and rejects oversized arguments",async()=>{
 const bridge=new McpToolBridge({
  transport:{listTools:async()=>[],callTool:async()=>({})},
  authorize:async()=>false,allowedTools:["read_file"],policies:{read_file:{effect:"read",inputSchema:{type:"object",properties:{path:{type:"string",maxLength:100000}},required:["path"],additionalProperties:false}}}
 });
 const base={name:"read_file",principal,scopeId:"tenant-1",requestId:"req-12345678"};
 assert.equal((await bridge.call({...base,arguments:{path:"README.md"}})).code,"MCP_TOOL_NOT_AUTHORIZED");
 assert.equal((await bridge.call({...base,arguments:{path:"x".repeat(70000)}})).code,"MCP_ARGUMENTS_TOO_LARGE");
});

test("enforces a per-request MCP tool-call budget",async()=>{
 let calls=0;
 const bridge=new McpToolBridge({
  transport:{listTools:async()=>[],callTool:async()=>{calls++;return {ok:true};}},
  authorize:async()=>true,allowedTools:["read_file"],policies:{read_file:{effect:"read",inputSchema:{type:"object",properties:{path:{type:"string",maxLength:1024}},required:["path"],additionalProperties:false}}},maxCallsPerRequest:1
 });
 const input={name:"read_file",arguments:{path:"README.md"},principal,scopeId:"tenant-1",requestId:"budget-request-123"};
 assert.equal((await bridge.call(input)).ok,true);
 assert.equal((await bridge.call(input)).code,"MCP_REQUEST_TOOL_BUDGET_EXCEEDED");
 assert.equal(calls,1);
});

test("MCP calls reject arguments outside the trusted local schema",async()=>{
 const bridge=new McpToolBridge({
  transport:{listTools:async()=>[],callTool:async()=>({})},authorize:async()=>true,
  allowedTools:["read_file"],policies:{read_file:{effect:"read",inputSchema:{type:"object",properties:{path:{type:"string",maxLength:16}},required:["path"],additionalProperties:false}}}
 });
 const base={name:"read_file",principal,scopeId:"tenant-1",requestId:"schema-request-123"};
 assert.equal((await bridge.call({...base,arguments:{path:"README.md",shell:"rm -rf"}})).code,"MCP_ARGUMENT_SCHEMA_INVALID");
 assert.equal((await bridge.call({...base,arguments:{path:"x".repeat(17)}})).code,"MCP_ARGUMENT_SCHEMA_INVALID");
});

test("MCP schema validator checks array item types and numeric bounds",async()=>{
 const bridge=new McpToolBridge({
  transport:{listTools:async()=>[],callTool:async()=>({})},authorize:async()=>true,
  allowedTools:["save_tags"],
  policies:{save_tags:{effect:"read",inputSchema:{type:"object",properties:{
   tags:{type:"array",items:{type:"string"},maxItems:3},
   score:{type:"number",minimum:0,maximum:1}
  },required:["tags","score"],additionalProperties:false}}}
 });
 const base={name:"save_tags",principal,scopeId:"tenant-1",requestId:"schema-array-123"};
 assert.equal((await bridge.call({...base,arguments:{tags:["one",{}],score:0.5}})).code,"MCP_ARGUMENT_SCHEMA_INVALID");
 assert.equal((await bridge.call({...base,arguments:{tags:["one"],score:2}})).code,"MCP_ARGUMENT_SCHEMA_INVALID");
});
