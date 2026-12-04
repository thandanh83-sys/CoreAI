import {createHash, randomUUID} from "node:crypto";
import {VersionedStateStore} from "../../memory_systems/versioned_state_store/index.js";
const ID=/^[a-z0-9][a-z0-9._:-]{0,127}$/;
const DECISIONS=new Set(["allowed","denied","approval_required","failed"]);
const GENESIS="GENESIS";
const validId=value=>typeof value==="string"&&ID.test(value);
function hashEntry(event){
 return createHash("sha256").update(JSON.stringify([
  event.eventId,event.scopeId,event.actorId,event.eventType,event.actionId,
  ...(event.requestId ? [event.requestId] : []),event.capability,event.decision,event.reasonCode,event.recordedAt,event.previousHash,
  ...(event.planDigest || event.approvalId ? [event.planDigest ?? null,event.approvalId ?? null] : [])
 ])).digest("hex");
}
function validateState(data){
 if(!data||typeof data!=="object"||Array.isArray(data)||!Array.isArray(data.events))return false;
 let previous=GENESIS;const ids=new Set();
 for(const event of data.events){
  if(!event||typeof event!=="object"||Array.isArray(event)||
   !validId(event.eventId)||!validId(event.scopeId)||!validId(event.actorId)||
   !validId(event.eventType)||!validId(event.actionId)||(event.requestId!=null&&!validId(event.requestId))||!validId(event.capability)||
   !validId(event.reasonCode)||!DECISIONS.has(event.decision)||
   (event.planDigest!=null&&!/^[a-f0-9]{64}$/.test(event.planDigest))||
   (event.approvalId!=null&&!validId(event.approvalId))||
   typeof event.recordedAt!=="string"||!Number.isFinite(Date.parse(event.recordedAt))||
   event.previousHash!==previous||typeof event.hash!=="string"||
   event.hash!==hashEntry(event)||ids.has(event.eventId))return false;
  ids.add(event.eventId);previous=event.hash;
 }
 return true;
}

/**
 * Append-only metadata journal with a SHA-256 hash chain.
 * The chain detects accidental edits; it is not a digital signature and does
 * not resist an attacker who can rewrite the whole file and recompute hashes.
 */
export class AuditLogger{
 constructor({filePath,maxEvents=100000,clock=()=>new Date()}={}){
  if(!Number.isInteger(maxEvents)||maxEvents<1)throw new RangeError("maxEvents must be positive");
  if(typeof clock!=="function")throw new TypeError("clock must be a function");
  this.maxEvents=maxEvents;this.clock=clock;
  this.store=new VersionedStateStore({filePath,schemaVersion:1,defaultData:{events:[]},validate:validateState});
  this.queue=Promise.resolve();
 }
 async _load(){
  const loaded=await this.store.load();
  if(loaded.errors.length&&loaded.source==="defaults")throw new Error("Audit log could not be recovered; refusing to start a new chain");
  if(!validateState(loaded.data))throw new Error("Audit log integrity verification failed");
  return loaded;
 }
 record(input={}){
  const operation=async()=>{
   if(!input||typeof input!=="object"||Array.isArray(input))throw new TypeError("event must be an object");
   const allowed=new Set(["eventId","scopeId","actorId","eventType","actionId","requestId","capability","decision","reasonCode","recordedAt","planDigest","approvalId"]);
   for(const key of Object.keys(input))if(!allowed.has(key))throw new TypeError("unsupported audit field: "+key);
   const event={
    eventId:input.eventId??randomUUID().toLowerCase(),
    scopeId:input.scopeId,actorId:input.actorId,eventType:input.eventType,
    actionId:input.actionId,...(input.requestId===undefined?{}:{requestId:input.requestId}),capability:input.capability,decision:input.decision,
    reasonCode:input.reasonCode,recordedAt:input.recordedAt??this.clock().toISOString(),
    planDigest:input.planDigest??null,approvalId:input.approvalId??null
   };
   for(const [key,value] of Object.entries(event)){
    if(key==="decision"){
     if(!DECISIONS.has(value))throw new TypeError("decision is unsupported");
    }else if(key==="recordedAt"){
     if(typeof value!=="string"||!Number.isFinite(Date.parse(value)))throw new TypeError("recordedAt must be a valid date");
    }else if(key==="planDigest"){
     if(value!==null&&!/^[a-f0-9]{64}$/.test(value))throw new TypeError("planDigest must be a SHA-256 hex digest");
    }else if(key==="approvalId"){
     if(value!==null&&!validId(value))throw new TypeError("approvalId must be a normalized identifier");
    }else if(!validId(value))throw new TypeError(key+" must be a normalized identifier");
   }
   const loaded=await this._load();
   if(loaded.data.events.length>=this.maxEvents)throw new Error("Audit log capacity reached; rotate only through an approved procedure");
   if(loaded.data.events.some(item=>item.eventId===event.eventId))throw new Error("eventId already exists");
   event.previousHash=loaded.data.events.at(-1)?.hash??GENESIS;
   event.hash=hashEntry(event);
   await this.store.save({events:[...loaded.data.events,event]});
   return {recorded:true,eventId:event.eventId,hash:event.hash,count:loaded.data.events.length+1};
  };
  const result=this.queue.then(operation);this.queue=result.catch(()=>{});return result;
 }
 async list({scopeId,limit=100}={}){
  if(!validId(scopeId))throw new TypeError("scopeId is required");
  if(!Number.isInteger(limit)||limit<1||limit>this.maxEvents)throw new RangeError("limit is invalid");
  await this.queue;const loaded=await this._load();
  return loaded.data.events.filter(event=>event.scopeId===scopeId).slice(-limit).reverse().map(event=>({...event}));
 }
 async verify(){
  await this.queue;const loaded=await this._load();const events=loaded.data.events;
  return {valid:true,count:events.length,headHash:events.at(-1)?.hash??GENESIS,source:loaded.source,recovered:loaded.recovered};
 }
 async healthCheck(){
  try{
   const result=await this.verify();
   return {ok:result.valid===true,status:result.valid?"ready":"integrity_failed",code:result.valid?null:"AUDIT_LOG_INTEGRITY_FAILED",count:result.count};
  }catch{return {ok:false,status:"unavailable",code:"AUDIT_LOG_UNAVAILABLE"};}
 }
}
export {PostgresAuditLedger} from "./postgres-ledger.js";
export default AuditLogger;
