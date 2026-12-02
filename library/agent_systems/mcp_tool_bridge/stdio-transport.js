import {spawn} from "node:child_process";
import {isAbsolute} from "node:path";
import {Buffer} from "node:buffer";

const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const BASE_ENV_KEYS=["PATH","HOME","TMPDIR","TMP","TEMP","SystemRoot","WINDIR"];
const DENIED_ENV_KEYS=new Set(["NODE_OPTIONS","NODE_PATH","LD_PRELOAD","DYLD_INSERT_LIBRARIES","PYTHONHOME","PYTHONPATH","PERL5OPT","RUBYOPT","BASH_ENV","ENV"]);

function buildEnvironment(extra={}){
 if(!isRecord(extra))throw new TypeError("MCP server env must be an object");
 const env={};
 for(const key of BASE_ENV_KEYS)if(process.env[key])env[key]=process.env[key];
 for(const [key,value] of Object.entries(extra)){
  if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)||DENIED_ENV_KEYS.has(key)||typeof value!=="string")throw new TypeError("invalid or unsafe MCP server environment entry");
  env[key]=value;
 }
 return env;
}

/** Minimal JSON-RPC MCP stdio client. Executable and arguments are host configuration only. */
export class McpStdioTransport{
 constructor({
  command,args=[],cwd=null,env={},protocolVersion="2025-03-26",
  clientName="openmind",clientVersion="0.1.0",requestTimeoutMs=15000,
  maxMessageBytes=1024*1024,maxPendingRequests=64,maxTools=500,
  spawnImpl=spawn
 }={}){
  if(typeof command!=="string"||!isAbsolute(command))throw new TypeError("MCP server command must be an absolute path");
  if(!Array.isArray(args)||args.length>64||args.some(arg=>typeof arg!=="string"||arg.length>4096))throw new TypeError("MCP server args must be a bounded string array");
  if(cwd!==null&&(typeof cwd!=="string"||!isAbsolute(cwd)))throw new TypeError("MCP server cwd must be null or an absolute path");
  if(typeof protocolVersion!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(protocolVersion))throw new TypeError("protocolVersion must be a date version");
  if(typeof clientName!=="string"||!clientName.trim()||typeof clientVersion!=="string"||!clientVersion.trim())throw new TypeError("client identity is required");
  if(!Number.isInteger(requestTimeoutMs)||requestTimeoutMs<100||requestTimeoutMs>120000)throw new RangeError("requestTimeoutMs is invalid");
  if(!Number.isInteger(maxMessageBytes)||maxMessageBytes<1024||maxMessageBytes>8*1024*1024)throw new RangeError("maxMessageBytes is invalid");
  if(!Number.isInteger(maxPendingRequests)||maxPendingRequests<1||maxPendingRequests>256)throw new RangeError("maxPendingRequests is invalid");
  if(!Number.isInteger(maxTools)||maxTools<1||maxTools>5000)throw new RangeError("maxTools is invalid");
  if(typeof spawnImpl!=="function")throw new TypeError("spawnImpl must be a function");
  this.command=command;this.args=[...args];this.cwd=cwd;this.env=buildEnvironment(env);
  this.protocolVersion=protocolVersion;this.clientName=clientName;this.clientVersion=clientVersion;
  this.requestTimeoutMs=requestTimeoutMs;this.maxMessageBytes=maxMessageBytes;
  this.maxPendingRequests=maxPendingRequests;this.maxTools=maxTools;this.spawnImpl=spawnImpl;
  this.child=null;this.buffer=Buffer.alloc(0);this.pending=new Map();this.nextId=1;
  this.readyPromise=null;this.initialized=false;this.closed=false;this.stderrBytes=0;
 }
 _write(message){
  if(!this.child||this.closed||this.child.stdin.destroyed)throw new Error("MCP stdio transport is not writable");
  const line=JSON.stringify(message)+"\n";
  if(Buffer.byteLength(line,"utf8")>this.maxMessageBytes)throw new RangeError("MCP request exceeds message limit");
  this.child.stdin.write(line);
 }
 _failAll(code){
  for(const [key,pending] of this.pending){
   clearTimeout(pending.timer);
   pending.signal?.removeEventListener("abort",pending.abort);
   const error=new Error(code);error.code=code;pending.reject(error);
   this.pending.delete(key);
  }
 }
 _handleLine(line){
  if(!line.trim())return;
  if(Buffer.byteLength(line,"utf8")>this.maxMessageBytes){this._failAll("MCP_MESSAGE_TOO_LARGE");this.close();return;}
  let message;
  try{message=JSON.parse(line);}catch{this._failAll("MCP_INVALID_JSON");this.close();return;}
  if(!isRecord(message)||message.jsonrpc!=="2.0"){this._failAll("MCP_INVALID_JSON_RPC");this.close();return;}
  if(message.id!==undefined){
   if(typeof message.method==="string"){
    try{this._write({jsonrpc:"2.0",id:message.id,error:{code:-32601,message:"Client-initiated server requests are not supported"}});}catch{}
    return;
   }
   const key=String(message.id),pending=this.pending.get(key);
   if(!pending)return;
   this.pending.delete(key);clearTimeout(pending.timer);
   pending.signal?.removeEventListener("abort",pending.abort);
   if(message.error){
    const error=new Error("MCP server returned a JSON-RPC error");error.code="MCP_REMOTE_ERROR";error.remoteCode=message.error.code;pending.reject(error);
   }else pending.resolve(message.result);
   return;
  }
  // Notifications are metadata from the server; they do not trigger host actions.
 }
 _spawn(){
  if(this.child)return;
  if(this.closed)throw new Error("MCP stdio transport has been closed");
  const options={shell:false,windowsHide:true,stdio:["pipe","pipe","pipe"],env:this.env};
  if(this.cwd)options.cwd=this.cwd;
  this.child=this.spawnImpl(this.command,this.args,options);
  this.child.stdout.on("data",chunk=>{
   this.buffer=Buffer.concat([this.buffer,Buffer.from(chunk)]);
   if(this.buffer.length>this.maxMessageBytes&&!this.buffer.includes(10)){this._failAll("MCP_MESSAGE_TOO_LARGE");this.close();return;}
   let newline;
   while((newline=this.buffer.indexOf(10))!==-1){
    const line=this.buffer.subarray(0,newline).toString("utf8");
    this.buffer=this.buffer.subarray(newline+1);
    this._handleLine(line);
   }
  });
  this.child.stderr.on("data",chunk=>{this.stderrBytes=Math.min(this.stderrBytes+chunk.length,64*1024);});
  this.child.once("error",()=>this._failAll("MCP_SERVER_PROCESS_ERROR"));
  this.child.once("close",()=>{this.closed=true;this._failAll("MCP_SERVER_PROCESS_CLOSED");});
 }
 _request(method,params={},signal=null){
  if(typeof method!=="string"||!method||!isRecord(params))return Promise.reject(new TypeError("invalid MCP request"));
  if(signal?.aborted)return Promise.reject(Object.assign(new Error("MCP request cancelled"),{code:"MCP_REQUEST_CANCELLED"}));
  if(this.pending.size>=this.maxPendingRequests)return Promise.reject(Object.assign(new Error("MCP request budget exceeded"),{code:"MCP_PENDING_LIMIT"}));
  const id=this.nextId++,key=String(id);
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{
    const pending=this.pending.get(key);
    this.pending.delete(key);
    pending?.signal?.removeEventListener("abort",pending.abort);
    const error=new Error("MCP request timed out");error.code="MCP_REQUEST_TIMEOUT";reject(error);
   },this.requestTimeoutMs);
   const abort=()=>{
    const item=this.pending.get(key);if(!item)return;
    this.pending.delete(key);clearTimeout(item.timer);
    const error=new Error("MCP request cancelled");error.code="MCP_REQUEST_CANCELLED";reject(error);
   };
   this.pending.set(key,{resolve,reject,timer,signal,abort});
   signal?.addEventListener("abort",abort,{once:true});
   if(signal?.aborted){abort();return;}
   try{this._write({jsonrpc:"2.0",id,method,params});}
   catch(error){this.pending.delete(key);clearTimeout(timer);signal?.removeEventListener("abort",abort);reject(error);}
  });
 }
 _notification(method,params={}){
  this._write({jsonrpc:"2.0",method,params});
 }
 async start({signal=null}={}){
  if(this.initialized)return {ok:true,protocolVersion:this.serverProtocolVersion};
  if(this.readyPromise)return this.readyPromise;
  this.readyPromise=(async()=>{
   this._spawn();
   const result=await this._request("initialize",{
    protocolVersion:this.protocolVersion,
    capabilities:{},
    clientInfo:{name:this.clientName,version:this.clientVersion}
   },signal);
   if(!isRecord(result)||typeof result.protocolVersion!=="string"||!isRecord(result.serverInfo))throw Object.assign(new Error("invalid MCP initialize response"),{code:"MCP_INITIALIZE_INVALID_RESPONSE"});
   if(result.protocolVersion!==this.protocolVersion)throw Object.assign(new Error("MCP protocol version negotiation failed"),{code:"MCP_PROTOCOL_VERSION_UNSUPPORTED"});
   this.serverProtocolVersion=result.protocolVersion;
   this.serverCapabilities=isRecord(result.capabilities)?result.capabilities:{};
   this.serverInfo=result.serverInfo;
   this._notification("notifications/initialized",{});
   this.initialized=true;
   return {ok:true,protocolVersion:this.serverProtocolVersion,serverInfo:this.serverInfo};
  })().catch(error=>{this._failAll("MCP_INITIALIZE_FAILED");this.close();throw error;});
  return this.readyPromise;
 }
 async listTools({signal=null}={}){
  await this.start({signal});
  const tools=[];let cursor=null;let pages=0;
  do{
   const result=await this._request("tools/list",cursor?{cursor}:{},signal);
   if(!isRecord(result)||!Array.isArray(result.tools))throw Object.assign(new Error("invalid MCP tools/list response"),{code:"MCP_TOOLS_LIST_INVALID"});
   tools.push(...result.tools);
   if(tools.length>this.maxTools)throw Object.assign(new Error("MCP server returned too many tools"),{code:"MCP_TOOL_COUNT_LIMIT"});
   cursor=typeof result.nextCursor==="string"&&result.nextCursor?result.nextCursor:null;
   pages+=1;
   if(pages>20)throw Object.assign(new Error("MCP tool pagination limit exceeded"),{code:"MCP_TOOL_PAGE_LIMIT"});
  }while(cursor);
  return tools;
 }
 async callTool({name,arguments:args={},signal=null}={}){
  await this.start({signal});
  if(typeof name!=="string"||!name.trim()||!isRecord(args))throw new TypeError("MCP tool name and arguments are required");
  return this._request("tools/call",{name,arguments:args},signal);
 }
 close(){
  if(this.closed)return;
  this.closed=true;
  this._failAll("MCP_TRANSPORT_CLOSED");
  const child=this.child;
  if(!child)return;
  try{child.stdin.end();}catch{}
  const killTimer=setTimeout(()=>{if(child.exitCode===null&&child.signalCode===null)try{child.kill("SIGKILL");}catch{}},1500);
  killTimer.unref?.();
  child.once("close",()=>clearTimeout(killTimer));
  try{child.kill("SIGTERM");}catch{}
 }
}
