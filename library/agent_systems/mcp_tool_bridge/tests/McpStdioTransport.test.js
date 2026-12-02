import test from "node:test";
import assert from "node:assert/strict";
import {EventEmitter} from "node:events";
import {PassThrough,Writable} from "node:stream";
import {McpStdioTransport} from "../stdio-transport.js";
import {McpToolBridge} from "../index.js";

function fakeSpawnFactory({ignoreInitialize=false}={}){
 const state={options:null,command:null,args:null,requests:[],child:null};
 const spawnImpl=(command,args,options)=>{
  state.command=command;state.args=args;state.options=options;
  const child=new EventEmitter();
  child.stdout=new PassThrough();child.stderr=new PassThrough();
  child.stdin=new Writable({
   write(chunk,encoding,callback){
    const message=JSON.parse(chunk.toString("utf8").trim());
    state.requests.push(message);
    if(message.method==="notifications/initialized"){callback();return;}
    if(ignoreInitialize&&message.method==="initialize"){callback();return;}
    let result;
    if(message.method==="initialize")result={protocolVersion:"2025-03-26",capabilities:{tools:{}},serverInfo:{name:"test-mcp",version:"1.0.0"}};
    else if(message.method==="tools/list")result={tools:[{name:"read_file",description:"Read a file",inputSchema:{type:"object",properties:{path:{type:"string"}}}}]};
    else if(message.method==="tools/call")result={content:[{type:"text",text:"file contents"}],isError:false};
    else result={};
    queueMicrotask(()=>child.stdout.write(JSON.stringify({jsonrpc:"2.0",id:message.id,result})+"\n"));
    callback();
   }
  });
  child.kill=()=>{child.emit("close",0,null);return true;};
  state.child=child;
  return child;
 };
 return {state,spawnImpl};
}

test("MCP stdio transport performs initialize, tools/list and tools/call without a shell",async()=>{
 const fake=fakeSpawnFactory();
 const transport=new McpStdioTransport({command:"/opt/openmind/mcp-server",args:["--stdio"],spawnImpl:fake.spawnImpl});
 const bridge=new McpToolBridge({
  transport,authorize:async()=>true,allowedTools:["read_file"],
  policies:{read_file:{effect:"read",inputSchema:{type:"object",properties:{path:{type:"string",maxLength:256}},required:["path"],additionalProperties:false}}}
 });
 const principal={type:"user",id:"user-1",tenantId:"tenant-1"};
 const discovered=await bridge.discover({principal,scopeId:"tenant-1",requestId:"discover-123"});
 assert.equal(discovered.ok,true);
 assert.deepEqual(discovered.tools.map(tool=>tool.name),["read_file"]);
 const result=await bridge.call({name:"read_file",arguments:{path:"README.md"},principal,scopeId:"tenant-1",requestId:"call-123"});
 assert.equal(result.ok,true);
 assert.equal(result.result.content[0].text,"file contents");
 assert.equal(result.resultIsUntrusted,true);
 assert.equal(fake.state.command,"/opt/openmind/mcp-server");
 assert.equal(fake.state.options.shell,false);
 assert.deepEqual(fake.state.args,["--stdio"]);
 assert.deepEqual(fake.state.requests.map(item=>item.method),["initialize","notifications/initialized","tools/list","tools/call"]);
 transport.close();
});

test("MCP stdio transport rejects unsafe executable paths and invalid environment",()=>{
 assert.throws(()=>new McpStdioTransport({command:"mcp-server"}),TypeError);
 assert.throws(()=>new McpStdioTransport({command:"/opt/mcp",env:{NODE_OPTIONS:"--require ./evil.js"}}),TypeError);
});

test("MCP stdio transport bounds initialization time",async()=>{
 const fake=fakeSpawnFactory({ignoreInitialize:true});
 const transport=new McpStdioTransport({command:"/opt/openmind/mcp-server",spawnImpl:fake.spawnImpl,requestTimeoutMs:100});
 await assert.rejects(transport.start(),error=>error.code==="MCP_REQUEST_TIMEOUT"||error.code==="MCP_INITIALIZE_FAILED");
});
