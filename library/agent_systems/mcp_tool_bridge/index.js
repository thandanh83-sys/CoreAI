import {Buffer} from "node:buffer";

const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const TOOL_NAME=/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/;
const MAX_ARGUMENT_BYTES=64*1024;
function validSchema(schema,depth=0){
 if(!isRecord(schema)||depth>8||schema.type!=="object"||!isRecord(schema.properties))return false;
 if(schema.required!==undefined&&(!Array.isArray(schema.required)||schema.required.some(key=>typeof key!=="string"||!Object.prototype.hasOwnProperty.call(schema.properties,key))))return false;
 if(schema.additionalProperties!==undefined&&schema.additionalProperties!==false)return false;
 return Object.entries(schema.properties).every(([key,field])=>key.length>0&&isRecord(field)&&["string","number","integer","boolean","array","object"].includes(field.type)&&
  (field.type!=="object"||validSchema(field,depth+1))&&(field.type!=="array"||isRecord(field.items)&&["string","number","integer","boolean"].includes(field.items.type)));
}
function validArguments(value,schema){
 if(!isRecord(value))return false;
 const properties=schema?.properties||{};
 if(Object.keys(value).some(key=>!Object.prototype.hasOwnProperty.call(properties,key)))return false;
 if((schema?.required||[]).some(key=>!Object.prototype.hasOwnProperty.call(value,key)))return false;
 for(const [key,item] of Object.entries(value)){
  const rule=properties[key];
  if(rule.enum&&!rule.enum.some(option=>option===item))return false;
  if(rule.type==="string"&&(typeof item!=="string"||(rule.maxLength!==undefined&&item.length>rule.maxLength)))return false;
  if(rule.type==="number"&&(typeof item!=="number"||!Number.isFinite(item)))return false;
  if(rule.type==="integer"&&!Number.isSafeInteger(item))return false;
  if(rule.type==="boolean"&&typeof item!=="boolean")return false;
  if(rule.type==="array"&&(!Array.isArray(item)||(rule.maxItems!==undefined&&item.length>rule.maxItems)))return false;
  if(rule.type==="object"&&!validArguments(item,rule))return false;
 }
 return true;
}

/**
 * Policy-enforcing bridge around a host-owned MCP transport.
 * Discovery metadata is treated as untrusted data; only explicit local
 * registrations can be called. This module does not start arbitrary servers.
 */
export class McpToolBridge{
 constructor({transport,authorize,verifyApproval=null,policies={},allowedTools=[],timeoutMs=15000,maxCallsPerRequest=8,maxResultBytes=128*1024}={}){
  if(!isRecord(transport)||typeof transport.listTools!=="function"||typeof transport.callTool!=="function")throw new TypeError("host MCP transport must implement listTools() and callTool()");
  if(typeof authorize!=="function")throw new TypeError("host authorization callback is required");
  if(verifyApproval!==null&&typeof verifyApproval!=="function")throw new TypeError("verifyApproval must be a function or null");
  if(!isRecord(policies))throw new TypeError("policies must be an object");
  if(!Array.isArray(allowedTools)||allowedTools.some(name=>typeof name!=="string"||!TOOL_NAME.test(name)))throw new TypeError("allowedTools must contain valid tool names");
  if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>120000)throw new RangeError("timeoutMs is invalid");
  if(!Number.isInteger(maxCallsPerRequest)||maxCallsPerRequest<1||maxCallsPerRequest>32)throw new RangeError("maxCallsPerRequest is invalid");
  if(!Number.isInteger(maxResultBytes)||maxResultBytes<1024||maxResultBytes>1024*1024)throw new RangeError("maxResultBytes is invalid");
  this.transport=transport;this.authorize=authorize;this.verifyApproval=verifyApproval;this.policies=new Map();this.allowedTools=new Set(allowedTools);
  for(const [name,policy] of Object.entries(policies)){
   if(!TOOL_NAME.test(name)||!isRecord(policy)||!["read","write"].includes(policy.effect))throw new TypeError("invalid MCP tool policy: "+name);
   if(policy.inputSchema!==undefined&&!validSchema(policy.inputSchema))throw new TypeError("invalid local MCP input schema: "+name);\n   this.policies.set(name,Object.freeze({effect:policy.effect,approvalRequired:policy.effect==="write"||policy.approvalRequired===true,inputSchema:policy.inputSchema||{type:"object",properties:{},additionalProperties:false}}));
  }
  this.timeoutMs=timeoutMs;this.maxCallsPerRequest=maxCallsPerRequest;this.maxResultBytes=maxResultBytes;this.callsByRequest=new Map();
 }
 async discover({principal,scopeId,signal=null}={}){
  if(!isRecord(principal)||typeof scopeId!=="string"||!scopeId)return {ok:false,status:"denied",code:"TRUSTED_SCOPE_REQUIRED"};
  if(signal?.aborted)return {ok:false,status:"cancelled",code:"REQUEST_CANCELLED"};
  let authorized=false;
  try{authorized=await this.authorize({principal,scopeId,requestId,toolName:"mcp.discover",effect:"read"})===true;}catch{authorized=false;}
  if(!authorized)return {ok:false,status:"denied",code:"MCP_DISCOVERY_NOT_AUTHORIZED"};
  let tools;
  try{tools=await this.transport.listTools({signal});}catch{return {ok:false,status:"unavailable",code:"MCP_DISCOVERY_FAILED"};}
  if(!Array.isArray(tools))return {ok:false,status:"failed",code:"INVALID_MCP_DISCOVERY_RESPONSE"};
  const available=tools.filter(tool=>isRecord(tool)&&typeof tool.name==="string"&&TOOL_NAME.test(tool.name)&&this.allowedTools.has(tool.name)&&this.policies.has(tool.name));
  return {ok:true,status:"completed",tools:available.map(tool=>({
   name:tool.name,description:typeof tool.description==="string"?tool.description.slice(0,1000):"",
   inputSchema:policy.inputSchema,
   effect:this.policies.get(tool.name).effect,
   approvalRequired:this.policies.get(tool.name).approvalRequired
  }))};
 }
 async call({name,arguments:args={},principal,scopeId,requestId,approval=null,signal=null}={}){
  if(typeof name!=="string"||!TOOL_NAME.test(name)||!isRecord(args)||!isRecord(principal)||typeof scopeId!=="string"||!scopeId||typeof requestId!=="string"||!requestId){
   return {ok:false,status:"rejected",code:"INVALID_MCP_CALL"};
  }
  const policy=this.policies.get(name);
  if(!this.allowedTools.has(name)||!policy)return {ok:false,status:"denied",code:"MCP_TOOL_NOT_ALLOWLISTED"};
  let size;
  try{size=Buffer.byteLength(JSON.stringify(args),"utf8");}catch{return {ok:false,status:"rejected",code:"INVALID_MCP_ARGUMENTS"};}
  if(size>MAX_ARGUMENT_BYTES)return {ok:false,status:"rejected",code:"MCP_ARGUMENTS_TOO_LARGE"};
  if(signal?.aborted)return {ok:false,status:"cancelled",code:"REQUEST_CANCELLED"};
  let authorized=false;
  try{authorized=await this.authorize({principal,scopeId,requestId,toolName:name,effect:policy.effect})===true;}catch{authorized=false;}
  if(!authorized)return {ok:false,status:"denied",code:"MCP_TOOL_NOT_AUTHORIZED"};
  if(policy.approvalRequired){
   if(!this.verifyApproval)return {ok:false,status:"denied",code:"MCP_APPROVAL_VERIFIER_UNAVAILABLE"};
   let approved=false;
   try{approved=await this.verifyApproval({principal,scopeId,requestId,toolName:name,approval})===true;}catch{approved=false;}
   if(!approved)return {ok:false,status:"denied",code:"MCP_APPROVAL_REQUIRED"};
  }
  const currentCount=this.callsByRequest.get(requestId)||0;
  if(currentCount>=this.maxCallsPerRequest)return {ok:false,status:"denied",code:"MCP_REQUEST_TOOL_BUDGET_EXCEEDED"};
  if(this.callsByRequest.size>=10000&&!this.callsByRequest.has(requestId))this.callsByRequest.delete(this.callsByRequest.keys().next().value);
  this.callsByRequest.set(requestId,currentCount+1);
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),this.timeoutMs);
  const onAbort=()=>controller.abort();
  if(signal?.aborted)controller.abort();else signal?.addEventListener("abort",onAbort,{once:true});
  try{
   const result=await this.transport.callTool({name,arguments:args,principal,scopeId,requestId,signal:controller.signal});
   const encoded=JSON.stringify(result);
   if(encoded===undefined||Buffer.byteLength(encoded,"utf8")>this.maxResultBytes)return {ok:false,status:"failed",code:"MCP_RESULT_TOO_LARGE"};
   if(controller.signal.aborted)return {ok:false,status:"cancelled",code:"MCP_CALL_CANCELLED"};
   return {ok:true,status:"completed",toolName:name,result};
  }catch{return {ok:false,status:"failed",code:"MCP_TOOL_CALL_FAILED"};}
  finally{clearTimeout(timeout);signal?.removeEventListener("abort",onAbort);}
 }
}
