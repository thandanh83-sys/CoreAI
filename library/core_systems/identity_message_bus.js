import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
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
  const identityRecord=this.identityRegistry?.get(fileId)||null;
  if(this.identityRegistry&&!identityRecord)throw new Error("Participant file identity is not registered: "+fileId);
  const stableFileId=identityRecord?.stable_id||null;
  const requestTypes=[...new Set(allowedTypes.map(validateType))],eventList=[...new Set(eventTypes.map(validateType))];
  const requestBus=new RequestResponseBus({transport:this.transportHub.connect(id),nodeId:id,timeoutMs:this.timeoutMs});
  const participant={id,fileId,stableFileId,role:role.trim(),domain:typeof domain==="string"&&domain.trim()?domain.trim():null,
   handler,requestBus,allowedTypes:requestTypes,eventTypes:eventList,requestsHandled:0,eventsHandled:0};
  for(const type of requestTypes)requestBus.onRequest(type,async(data,{message,respond})=>{
   const source=this.participants.get(message.from);
   const envelope=Object.freeze({schemaVersion:1,messageId:message.requestId,traceId:data?.traceId||message.requestId,type,
    from:message.from,fromFileId:data?.fromFileId||source?.fileId||null,fromStableFileId:data?.fromStableFileId||source?.stableFileId||null,to:id,toFileId:fileId,toStableFileId:participant.stableFileId,fromRole:source?.role||"unregistered-transport-peer",
    toRole:participant.role,domain:participant.domain,hopCount:data?.hopCount||1,createdAt:data?.createdAt||null,payload:data?.payload});
   try{participant.requestsHandled+=1;const result=await handler(envelope);respond({ok:true,payload:result,traceId:envelope.traceId,responder:id,responderFileId:fileId,responderStableFileId:participant.stableFileId});}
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
  this.participants.set(id,participant);return Object.freeze({id,fileId,stableFileId,role:participant.role,domain:participant.domain});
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
  const response=await source.requestBus.request(messageType,{schemaVersion:1,traceId,createdAt:new Date().toISOString(),hopCount:1,fromFileId:source.fileId,fromStableFileId:source.stableFileId,payload},{to,timeoutMs});
  if(response===null)return {ok:false,status:"timeout",code:"MESSAGE_TIMEOUT",traceId,from,to,type:messageType};
  if(response?.ok!==true)return {ok:false,status:response?.status||"handler_failed",code:response?.code||"IDENTITY_MESSAGE_DELIVERY_FAILED",error:response?.error||null,traceId,from,to,type:messageType};
  return {ok:true,status:"delivered",payload:response.payload,traceId,messageId:traceId,from,to,fromFileId:source.fileId,fromStableFileId:source.stableFileId,toFileId:target.fileId,toStableFileId:target.stableFileId,responderStableFileId:response.responderStableFileId||null,type:messageType};
 }
 publish({from,type,payload={},to="all",traceId=randomUUID()}={}){
  if(this.closed)return {ok:false,status:"closed",code:"IDENTITY_MESSAGE_BUS_CLOSED",recipients:[]};
  const source=this.participants.get(from);if(!source)return {ok:false,status:"rejected",code:"UNKNOWN_MESSAGE_SENDER",recipients:[]};
  const messageType=validateType(type);
  if(payloadBytes(payload)>this.maxPayloadBytes)return {ok:false,status:"rejected",code:"MESSAGE_PAYLOAD_TOO_LARGE",recipients:[]};
  if(to!=="all"&&!this.participants.has(to))return {ok:false,status:"rejected",code:"UNKNOWN_MESSAGE_RECIPIENT",recipients:[]};
  const recipients=[...this.participants.values()].filter(x=>x.id!==from&&x.eventTypes.includes(messageType)&&(to==="all"||x.id===to));
  source.requestBus.publish(messageType,{schemaVersion:1,traceId,createdAt:new Date().toISOString(),hopCount:1,fromFileId:source.fileId,fromStableFileId:source.stableFileId,payload},to);
  return {ok:true,status:"published",traceId,recipients:recipients.map(x=>x.id)};
 }
 unregister(id){const participant=this.participants.get(id);if(!participant)return false;participant.requestBus.close({closeTransport:true});this.participants.delete(id);return true;}
 listParticipants(){return [...this.participants.values()].map(x=>({id:x.id,fileId:x.fileId,stableFileId:x.stableFileId,role:x.role,domain:x.domain,allowedTypes:[...x.allowedTypes],eventTypes:[...x.eventTypes],requestsHandled:x.requestsHandled,eventsHandled:x.eventsHandled})).sort((a,b)=>a.id.localeCompare(b.id));}
 close(){if(this.closed)return false;this.closed=true;for(const p of this.participants.values())p.requestBus.close({closeTransport:true});this.participants.clear();return true;}
}
export default IdentityMessageBus;


/**
 * Signed HTTP federation transport for IdentityMessageBus.
 *
 * Each peer is explicitly trusted by id, URL and shared secret. This adapter
 * provides authenticated, replay-bounded best-effort delivery; it is not a
 * durable broker and does not grant execution permissions.
 */
export class FederatedHttpTransportHub {
 constructor({nodeId,peers=[],fetchImpl=globalThis.fetch,now=()=>Date.now(),maxClockSkewMs=30000,
  maxPayloadBytes=256*1024,maxReplayEntries=10000,onDeliveryError=()=>{}}={}) {
  if(typeof nodeId!=="string"||!nodeId.trim())throw new TypeError("federation nodeId is required");
  if(!Array.isArray(peers))throw new TypeError("federation peers must be an array");
  if(typeof fetchImpl!=="function")throw new TypeError("fetchImpl must be a function");
  if(typeof now!=="function")throw new TypeError("now must be a function");
  if(!Number.isSafeInteger(maxClockSkewMs)||maxClockSkewMs<0)throw new RangeError("maxClockSkewMs must be non-negative");
  if(!Number.isSafeInteger(maxPayloadBytes)||maxPayloadBytes<1)throw new RangeError("maxPayloadBytes must be positive");
  if(!Number.isSafeInteger(maxReplayEntries)||maxReplayEntries<1)throw new RangeError("maxReplayEntries must be positive");
  if(typeof onDeliveryError!=="function")throw new TypeError("onDeliveryError must be a function");
  this.nodeId=nodeId;this.fetchImpl=fetchImpl;this.now=now;this.maxClockSkewMs=maxClockSkewMs;
  this.maxPayloadBytes=maxPayloadBytes;this.maxReplayEntries=maxReplayEntries;this.onDeliveryError=onDeliveryError;
  this.peers=new Map();this.connections=new Map();this.remoteRoutes=new Map();this.seenNonces=new Map();this.closed=false;
  for(const peer of peers){
   if(!peer||typeof peer.id!=="string"||!peer.id.trim()||typeof peer.url!=="string"||!/^https:\/\//i.test(peer.url)||
    typeof peer.secret!=="string"||peer.secret.length<32)throw new TypeError("Each federation peer requires id, HTTPS url and a 32+ character secret");
   if(this.peers.has(peer.id))throw new Error("Duplicate federation peer: "+peer.id);
   const participantIds=peer.participantIds===undefined?null:peer.participantIds;
   if(participantIds!==null&&(!Array.isArray(participantIds)||!participantIds.every(x=>typeof x==="string"&&x.trim())))throw new TypeError("peer participantIds must be an array of strings");
   this.peers.set(peer.id,Object.freeze({id:peer.id,url:peer.url,secret:peer.secret,participantIds:participantIds?new Set(participantIds):null}));
  }
 }
 connect(nodeId){
  if(this.closed)throw new Error("Federated transport hub is closed");
  if(typeof nodeId!=="string"||!nodeId.trim())throw new TypeError("transport nodeId is required");
  if(this.connections.has(nodeId))throw new Error("Transport node is already connected: "+nodeId);
  const listeners=new Set(),hub=this;this.connections.set(nodeId,listeners);let closed=false;
  return {
   send(message){if(closed)throw new Error("Transport connection is closed");hub._send(message,nodeId);},
   subscribe(listener){if(closed)throw new Error("Transport connection is closed");if(typeof listener!=="function")throw new TypeError("listener must be a function");listeners.add(listener);return()=>listeners.delete(listener);},
   close(){if(closed)return false;closed=true;listeners.clear();hub.connections.delete(nodeId);return true;}
  };
 }
 _deliverLocal(message){
  const targets=message.to==="all"?[...this.connections.entries()].filter(([id])=>id!==message.from).map(([,set])=>set):
   [this.connections.get(message.to)].filter(Boolean);
  for(const set of targets)for(const listener of [...set]){try{listener(message);}catch{/* isolate local subscribers */}}
 }
 _signature(secret,timestamp,nonce,message){
  return createHmac("sha256",secret).update(String(timestamp)+"\n"+nonce+"\n"+JSON.stringify(message)).digest("hex");
 }
 _send(message,fromNodeId){
  if(!message||typeof message!=="object"||Array.isArray(message))throw new TypeError("federation message must be an object");
  const serialized=JSON.stringify(message);
  if(Buffer.byteLength(serialized,"utf8")>this.maxPayloadBytes)throw new RangeError("Federation message exceeds payload limit");
  if(message.from!==fromNodeId)throw new Error("Federation sender identity does not match transport connection");
  const localTarget=message.to==="all"||this.connections.has(message.to);
  if(localTarget)this._deliverLocal(message);
  if(message.to!=="all"&&localTarget)return;
  let targets;
  if(message.to==="all")targets=[...this.peers.values()];
  else {
   const routedPeer=this.remoteRoutes.get(message.to);
   targets=routedPeer?[this.peers.get(routedPeer)].filter(Boolean):[...this.peers.values()].filter(peer=>!peer.participantIds||peer.participantIds.has(message.to));
  }
  for(const peer of targets)this._post(peer,message);
 }
 async _post(peer,message){
  const timestamp=this.now(),nonce=randomUUID(),signature=this._signature(peer.secret,timestamp,nonce,message);
  try{
   const response=await this.fetchImpl(peer.url,{method:"POST",headers:{"content-type":"application/json",
    "x-openmind-peer":this.nodeId,"x-openmind-timestamp":String(timestamp),"x-openmind-nonce":nonce,
    "x-openmind-signature":signature},body:JSON.stringify(message)});
   if(!response?.ok)throw new Error("Federation peer returned HTTP "+(response?.status??"unknown"));
  }catch(error){try{this.onDeliveryError({peerId:peer.id,messageId:message.requestId||null,error:error instanceof Error?error.message:String(error)});}catch{/* isolate telemetry */}}
 }
 accept({peerId,timestamp,nonce,signature,message}={}){
  if(this.closed)return {ok:false,code:"FEDERATION_HUB_CLOSED"};
  const peer=this.peers.get(peerId);
  if(!peer)return {ok:false,code:"UNKNOWN_FEDERATION_PEER"};
  if(!Number.isFinite(Number(timestamp))||Math.abs(this.now()-Number(timestamp))>this.maxClockSkewMs)return {ok:false,code:"FEDERATION_TIMESTAMP_REJECTED"};
  if(typeof nonce!=="string"||nonce.length<16||nonce.length>128||typeof signature!=="string"||!/^[a-f0-9]{64}$/i.test(signature))return {ok:false,code:"FEDERATION_AUTH_HEADERS_INVALID"};
  if(!message||typeof message!=="object"||Array.isArray(message)||typeof message.from!=="string"||typeof message.to!=="string")return {ok:false,code:"FEDERATION_MESSAGE_INVALID"};
  let serialized;try{serialized=JSON.stringify(message);}catch{return {ok:false,code:"FEDERATION_MESSAGE_INVALID"};}
  if(Buffer.byteLength(serialized,"utf8")>this.maxPayloadBytes)return {ok:false,code:"FEDERATION_PAYLOAD_TOO_LARGE"};
  if(peer.participantIds&&!peer.participantIds.has(message.from))return {ok:false,code:"FEDERATION_SENDER_NOT_ALLOWED"};
  const expected=this._signature(peer.secret,Number(timestamp),nonce,message);
  const supplied=Buffer.from(signature,"hex"),wanted=Buffer.from(expected,"hex");
  if(supplied.length!==wanted.length||!timingSafeEqual(supplied,wanted))return {ok:false,code:"FEDERATION_SIGNATURE_INVALID"};
  if(message.to!=="all"&&!this.connections.has(message.to))return {ok:false,code:"FEDERATION_RECIPIENT_NOT_FOUND"};
  const replayKey=peerId+":"+nonce;
  if(this.seenNonces.has(replayKey))return {ok:false,code:"FEDERATION_REPLAY_REJECTED"};
  if(this.seenNonces.size>=this.maxReplayEntries)this.seenNonces.delete(this.seenNonces.keys().next().value);
  this.seenNonces.set(replayKey,Number(timestamp));
  this.remoteRoutes.set(message.from,peerId);
  this._deliverLocal(message);
  return {ok:true,code:"FEDERATION_MESSAGE_ACCEPTED",deliveredTo:message.to};
 }
 async handleHttpRequest(request){
  const respond=(body,status)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8"}});
  if(!request||typeof request.method!=="string")return respond({ok:false,code:"FEDERATION_REQUEST_INVALID"},400);
  if(request.method.toUpperCase()!=="POST")return respond({ok:false,code:"FEDERATION_METHOD_NOT_ALLOWED"},405);
  try{
   const body=await request.text();
   if(typeof body!=="string"||Buffer.byteLength(body,"utf8")>this.maxPayloadBytes)return respond({ok:false,code:"FEDERATION_PAYLOAD_TOO_LARGE"},413);
   let message;try{message=JSON.parse(body);}catch{return respond({ok:false,code:"FEDERATION_JSON_INVALID"},400);}
   const header=name=>request.headers?.get?.(name)||request.headers?.[name.toLowerCase()]||null;
   const result=this.accept({
    peerId:header("x-openmind-peer"),timestamp:header("x-openmind-timestamp"),
    nonce:header("x-openmind-nonce"),signature:header("x-openmind-signature"),message
   });
   return respond(result,result.ok?202:401);
  }catch(error){
   return respond({ok:false,code:"FEDERATION_REQUEST_FAILED",error:error instanceof Error?error.message:String(error)},400);
  }
 }
 listPeers(){return [...this.peers.values()].map(({id,url,participantIds})=>({id,url,participantIds:participantIds?[...participantIds]:null}));}
 close(){if(this.closed)return false;this.closed=true;this.connections.clear();this.remoteRoutes.clear();this.seenNonces.clear();return true;}
}
