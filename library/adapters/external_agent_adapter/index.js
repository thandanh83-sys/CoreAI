import {Buffer} from "node:buffer";
const ID=/^[a-z0-9][a-z0-9._:-]{0,127}$/;
function isRecord(value){return value!==null&&typeof value==="object"&&!Array.isArray(value);}
function jsonBytes(value){
 try{return Buffer.byteLength(JSON.stringify(value),"utf8");}
 catch{throw new TypeError("input must be JSON-serializable");}
}
function rejectSensitiveKeys(value,path="$",seen=new Set()){
 if(value===null||typeof value!=="object")return;
 if(seen.has(value))throw new TypeError("cyclic input is not supported");
 seen.add(value);
 for(const [key,child] of Object.entries(value)){
  if(/(password|secret|token|api[_-]?key|private[_-]?key|credential)/i.test(key))
   throw new TypeError("sensitive field names are not allowed in external agent input");
  rejectSensitiveKeys(child,path+"."+key,seen);
 }
 seen.delete(value);
}

/**
 * Read-only external-agent protocol adapter.
 * Network transport, DNS/egress controls, TLS, authentication and provider
 * credentials must be supplied and enforced by the trusted host.
 */
export class ExternalAgentAdapter{
 constructor({targets=[],transport,authorize,maxInputBytes=65536,maxOutputBytes=262144}={}){
  if(!Array.isArray(targets))throw new TypeError("targets must be an array");
  if(typeof transport!=="function")throw new TypeError("host-injected transport is required");
  if(typeof authorize!=="function")throw new TypeError("host-injected authorization is required");
  if(!Number.isInteger(maxInputBytes)||maxInputBytes<1)throw new RangeError("maxInputBytes must be positive");
  if(!Number.isInteger(maxOutputBytes)||maxOutputBytes<1)throw new RangeError("maxOutputBytes must be positive");
  this.targets=new Map();
  for(const target of targets){
   if(!isRecord(target)||!ID.test(target.id)||!ID.test(target.providerId)||
      !Array.isArray(target.capabilities)||!target.capabilities.length||
      !target.capabilities.every(x=>typeof x==="string"&&ID.test(x))||
      new Set(target.capabilities).size!==target.capabilities.length)
    throw new TypeError("each target requires unique IDs and a non-empty capability allowlist");
   if(this.targets.has(target.id))throw new Error("duplicate external target ID");
   this.targets.set(target.id,{id:target.id,providerId:target.providerId,capabilities:new Set(target.capabilities)});
  }
  this.transport=transport;this.authorize=authorize;
  this.maxInputBytes=maxInputBytes;this.maxOutputBytes=maxOutputBytes;
 }

 async invoke({targetId,requestId,scopeId,principal,capability,input={},signal=null}={}){
  for(const [key,value] of Object.entries({targetId,requestId,scopeId,capability}))
   if(typeof value!=="string"||!ID.test(value))return {ok:false,status:"rejected",code:"INVALID_"+key.toUpperCase()};
  if(!isRecord(principal)||typeof principal.id!=="string"||!ID.test(principal.id)||
     typeof principal.scopeId!=="string"||principal.scopeId!==scopeId)
   return {ok:false,status:"denied",code:"TRUSTED_PRINCIPAL_SCOPE_REQUIRED"};
  const target=this.targets.get(targetId);
  if(!target||!target.capabilities.has(capability))return {ok:false,status:"denied",code:"EXTERNAL_CAPABILITY_NOT_ALLOWLISTED"};
  try{
   if(!isRecord(input))throw new TypeError("input must be a JSON object");
   rejectSensitiveKeys(input);
   if(jsonBytes(input)>this.maxInputBytes)return {ok:false,status:"rejected",code:"INPUT_LIMIT_EXCEEDED"};
  }catch(error){
   return {ok:false,status:"rejected",code:error instanceof TypeError?"INVALID_OR_SENSITIVE_INPUT":"INPUT_VALIDATION_FAILED"};
  }

  let allowed=false;
  try{
   allowed=await this.authorize({principal,scopeId,targetId,providerId:target.providerId,capability,requestId})===true;
  }catch{allowed=false;}
  if(!allowed)return {ok:false,status:"denied",code:"EXTERNAL_CALL_NOT_AUTHORIZED"};
  if(signal?.aborted)return {ok:false,status:"cancelled",code:"REQUEST_CANCELLED"};

  const envelope={schemaVersion:1,requestId,scopeId,capability,input};
  let response;
  try{
   response=await this.transport({providerId:target.providerId,envelope,signal});
  }catch{
   return {ok:false,status:"failed",code:"EXTERNAL_TRANSPORT_FAILED"};
  }
  if(!isRecord(response)||response.requestId!==requestId||
     !["completed","failed","denied"].includes(response.status))
   return {ok:false,status:"failed",code:"INVALID_EXTERNAL_RESPONSE"};
  if(response.status!=="completed")return {ok:false,status:response.status,code:"EXTERNAL_AGENT_"+response.status.toUpperCase()};
  if(!isRecord(response.output)||jsonBytes(response.output)>this.maxOutputBytes)
   return {ok:false,status:"failed",code:"INVALID_OR_OVERSIZED_EXTERNAL_OUTPUT"};
  return {ok:true,status:"completed",requestId,targetId,providerId:target.providerId,output:response.output};
 }
}
export default ExternalAgentAdapter;
