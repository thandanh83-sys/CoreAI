import { randomUUID } from "node:crypto";
import { RequestResponseBus } from "./request_response_bus/index.js";
const DEFAULT_MAX_PAYLOAD_BYTES=256*1024,DEFAULT_TIMEOUT_MS=15000;
const TYPE_PATTERN=/^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/;
function validateType(type){if(typeof type!=="string"||!TYPE_PATTERN.test(type))throw new TypeError("message type must be a lowercase dotted identifier");return type;}
function payloadBytes(payload){let value;try{value=JSON.stringify(payload);}catch{throw new TypeError("message payload must be JSON-serializable");}
 if(typeof value!=="string")throw new TypeError("message payload must be JSON-serializable");return Buffer.byteLength(value,"utf8");}
class InMemoryTransportHub {
 constructor(){this.connections=new Map();}
 connect(nodeId){if(this.connections.has(nodeId))throw new Error("Transport node is already connected: "+nodeId);
  const listeners=new Set(),hub=this;this.connections.set(nodeId,listeners);let closed=false;
  return {
   send(message){if(closed)throw new Error("Transport connection is closed");
    const targets=message.to==="all"?[...hub.connections.entries()].filter(([id])=>id!==message.from).map(([,b])=>b):[hub.connections.get(message.to)].filter(Boolean);
    for(const target of targets)for(const listener of [...target]){try{listener(message);}catch{/* isolate subscribers */}}},
   subscribe(listener){if(closed)throw new Error("Transport connection is closed");if(typeof listener!=="function")throw new TypeError("listener must be a function");listeners.add(listener);return()=>listeners.delete(listener);},
   close(){if(closed)return false;closed=true;listeners.clear();hub.connections.delete(nodeId);return true;}
  };
 }
}
/** Typed, identity-aware local messaging layered on the existing RequestResponseBus. */
export class IdentityMessageBus {
 constructor({identityRegistry=null,maxPayloadBytes=DEFAULT_MAX_PAYLOAD_BYTES,timeoutMs=DEFAULT_TIMEOUT_MS,maxHops=4,transportHub=new InMemoryTransportHub()}={}){
  if(identityRegistry!==null&&typeof identityRegistry.get!=="function")throw new TypeError("identityRegistry must implement get()");
  if(!Number.isSafeInteger(maxPayloadBytes)||maxPayloadBytes<1)throw new RangeError("maxPayloadBytes must be positive");
  if(!Number.isFinite(timeoutMs)||timeoutMs<1)throw new RangeError("timeoutMs must be positive");
  if(!Number.isSafeInteger(maxHops)||maxHops<1)throw new RangeError("maxHops must be positive");
  if(!transportHub||typeof transportHub.connect!=="function")throw new TypeError("transportHub must implement connect()");
  this.identityRegistry=identityRegistry;this.maxPayloadBytes=maxPayloadBytes;this.timeoutMs=timeoutMs;this.maxHops=maxHops;this.transportHub=transportHub;
  this.participants=new Map();this.closed=false;
 }
 register({id,fileId,role,domain=null,handler,allowedTypes=[],eventTypes=[]}={}){
  if(this.closed)throw new Error("IdentityMessageBus is closed");
  if(typeof id!=="string"||!id.trim())throw new TypeError("participant id is required");
  if(typeof fileId!=="string"||!fileId.startsWith("om-file:"))throw new TypeError("participant fileId must be a canonical om-file ID");
  if(typeof role!=="string"||!role.trim())throw new TypeError("participant role is required");
  if(typeof handler!=="function")throw new TypeError("participant handler is required");
  if(!Array.isArray(allowedTypes)||!allowedTypes.every(x=>typeof x==="string"))throw new TypeError("allowedTypes must be an array");
  if(!Array.isArray(eventTypes)||!eventTypes.every(x=>typeof x==="string"))throw new TypeError("eventTypes must be an array");
  if(this.participants.has(id))throw new Error("Duplicate message participant: "+id);
  if(this.identityRegistry&&!this.identityRegistry.get(fileId))throw new Error("Participant file identity is not registered: "+fileId);
  const requestTypes=[...new Set(allowedTypes.map(validateType))],eventList=[...new Set(eventTypes.map(validateType))];
  const requestBus=new RequestResponseBus({transport:this.transportHub.connect(id),nodeId:id,timeoutMs:this.timeoutMs});
  const participant={id,fileId,role:role.trim(),domain:typeof domain==="string"&&domain.trim()?domain.trim():null,
   handler,requestBus,allowedTypes:requestTypes,eventTypes:eventList,requestsHandled:0,eventsHandled:0};
  for(const type of requestTypes)requestBus.onRequest(type,async(data,{message,respond})=>{
   const source=this.participants.get(message.from);
   const envelope=Object.freeze({schemaVersion:1,messageId:message.requestId,traceId:data?.traceId||message.requestId,type,
    from:message.from,fromFileId:source?.fileId||null,to:id,toFileId:fileId,fromRole:source?.role||"unregistered-transport-peer",
    toRole:participant.role,domain:participant.domain,hopCount:data?.hopCount||1,createdAt:data?.createdAt||null,payload:data?.payload});
   try{participant.requestsHandled+=1;const result=await handler(envelope);respond({ok:true,payload:result,traceId:envelope.traceId,responder:id,responderFileId:fileId});}
   catch(error){respond({ok:false,status:"handler_failed",code:"IDENTITY_MESSAGE_HANDLER_FAILED",
    error:error instanceof Error?error.message:String(error),traceId:envelope.traceId});}
  });
  for(const type of eventList)requestBus.subscribe(type,async(data,message)=>{
   const source=this.participants.get(message.from);
   const envelope=Object.freeze({schemaVersion:1,messageId:message.requestId||randomUUID(),traceId:data?.traceId||randomUUID(),type,
    from:message.from,fromFileId:source?.fileId||null,to:id,toFileId:fileId,fromRole:source?.role||"unregistered-transport-peer",
    toRole:participant.role,domain:participant.domain,hopCount:data?.hopCount||1,createdAt:data?.createdAt||null,payload:data?.payload});
   try{participant.eventsHandled+=1;await handler(envelope);}catch{/* isolate event consumers */}
  });
  this.participants.set(id,participant);return Object.freeze({id,fileId,role:participant.role,domain:participant.domain});
 }
 async request({from,to,type,payload={},timeoutMs=this.timeoutMs,traceId=randomUUID()}={}){
  if(this.closed)return {ok:false,status:"closed",code:"IDENTITY_MESSAGE_BUS_CLOSED"};
  const source=this.participants.get(from),target=this.participants.get(to);
  if(!source)return {ok:false,status:"rejected",code:"UNKNOWN_MESSAGE_SENDER"};
  if(!target)return {ok:false,status:"rejected",code:"UNKNOWN_MESSAGE_RECIPIENT"};
  if(from===to)return {ok:false,status:"rejected",code:"SELF_MESSAGE_NOT_SUPPORTED"};
  const messageType=validateType(type);
  if(!target.allowedTypes.includes(messageType))return {ok:false,status:"rejected",code:"MESSAGE_TYPE_NOT_ALLOWED"};
  if(payloadBytes(payload)>this.maxPayloadBytes)return {ok:false,status:"rejected",code:"MESSAGE_PAYLOAD_TOO_LARGE"};
  if(!Number.isFinite(timeoutMs)||timeoutMs<1)throw new RangeError("timeoutMs must be positive");
  const response=await source.requestBus.request(messageType,{schemaVersion:1,traceId,createdAt:new Date().toISOString(),hopCount:1,payload},{to,timeoutMs});
  if(response===null)return {ok:false,status:"timeout",code:"MESSAGE_TIMEOUT",traceId,from,to,type:messageType};
  if(response?.ok!==true)return {ok:false,status:response?.status||"handler_failed",code:response?.code||"IDENTITY_MESSAGE_DELIVERY_FAILED",error:response?.error||null,traceId,from,to,type:messageType};
  return {ok:true,status:"delivered",payload:response.payload,traceId,messageId:traceId,from,to,fromFileId:source.fileId,toFileId:target.fileId,type:messageType};
 }
 publish({from,type,payload={},to="all",traceId=randomUUID()}={}){
  if(this.closed)return {ok:false,status:"closed",code:"IDENTITY_MESSAGE_BUS_CLOSED",recipients:[]};
  const source=this.participants.get(from);if(!source)return {ok:false,status:"rejected",code:"UNKNOWN_MESSAGE_SENDER",recipients:[]};
  const messageType=validateType(type);
  if(payloadBytes(payload)>this.maxPayloadBytes)return {ok:false,status:"rejected",code:"MESSAGE_PAYLOAD_TOO_LARGE",recipients:[]};
  if(to!=="all"&&!this.participants.has(to))return {ok:false,status:"rejected",code:"UNKNOWN_MESSAGE_RECIPIENT",recipients:[]};
  const recipients=[...this.participants.values()].filter(x=>x.id!==from&&x.eventTypes.includes(messageType)&&(to==="all"||x.id===to));
  source.requestBus.publish(messageType,{schemaVersion:1,traceId,createdAt:new Date().toISOString(),hopCount:1,payload},to);
  return {ok:true,status:"published",traceId,recipients:recipients.map(x=>x.id)};
 }
 listParticipants(){return [...this.participants.values()].map(x=>({id:x.id,fileId:x.fileId,role:x.role,domain:x.domain,allowedTypes:[...x.allowedTypes],eventTypes:[...x.eventTypes],requestsHandled:x.requestsHandled,eventsHandled:x.eventsHandled})).sort((a,b)=>a.id.localeCompare(b.id));}
 close(){if(this.closed)return false;this.closed=true;for(const p of this.participants.values())p.requestBus.close({closeTransport:true});this.participants.clear();return true;}
}
export default IdentityMessageBus;
