import {randomUUID} from "node:crypto";
import {VersionedStateStore} from "../versioned_state_store/index.js";
import {KnowledgeGraph} from "../../knowledge_systems/knowledge_graph/index.js";

const ID=/^[a-z0-9][a-z0-9._:-]{0,127}$/;
const EVENTS=new Set(["assert","retract","supersede"]);
function validId(value){return typeof value==="string"&&ID.test(value);}
function validateFact(input,scopeId,recordedAt){
 if(!input||typeof input!=="object"||Array.isArray(input))throw new TypeError("fact must be an object");
 const allowed=new Set(["id","subject","predicate","value","sourceId","confidence"]);
 for(const key of Object.keys(input))if(!allowed.has(key))throw new TypeError("unsupported fact field: "+key);
 for(const key of ["id","subject","predicate","sourceId"])if(!validId(input[key]))throw new TypeError(key+" must be a normalized identifier");
 const value=input.value;
 if(!(typeof value==="string"&&value.trim().length>0&&value.length<=2000)&&
    !(typeof value==="number"&&Number.isFinite(value))&&typeof value!=="boolean")
  throw new TypeError("fact.value must be a non-empty short string, finite number or boolean");
 const confidence=input.confidence??1;
 if(typeof confidence!=="number"||!Number.isFinite(confidence)||confidence<0||confidence>1)throw new RangeError("confidence must be between 0 and 1");
 return {id:input.id,scopeId,subject:input.subject,predicate:input.predicate,value,sourceId:input.sourceId,confidence,recordedAt};
}
function validateEvent(event){
 if(!event||typeof event!=="object"||Array.isArray(event)||!EVENTS.has(event.type)||
   !validId(event.eventId)||!validId(event.scopeId)||!validId(event.actorId)||
   !validId(event.factId)||!validId(event.reasonCode)||
   typeof event.recordedAt!=="string"||!Number.isFinite(Date.parse(event.recordedAt)))return false;
 if(event.type==="assert"){
  const f=event.fact;
  return f&&f.id===event.factId&&f.scopeId===event.scopeId&&validId(f.subject)&&validId(f.predicate)&&validId(f.sourceId)&&
   (typeof f.value==="string"&&f.value.length>0&&f.value.length<=2000||typeof f.value==="number"&&Number.isFinite(f.value)||typeof f.value==="boolean")&&
   typeof f.confidence==="number"&&f.confidence>=0&&f.confidence<=1&&typeof f.recordedAt==="string"&&Number.isFinite(Date.parse(f.recordedAt));
 }
 if(event.fact!==undefined)return false;
 if(event.type==="supersede")return validId(event.replacementFactId)&&event.replacementFactId!==event.factId;
 return event.replacementFactId===undefined;
}
function project(events){
 const facts=new Map(),eventIds=new Set();
 for(const event of events){
  if(!validateEvent(event))throw new Error("invalid memory event");
  if(eventIds.has(event.eventId))throw new Error("duplicate memory event id");
  eventIds.add(event.eventId);
  const key=event.scopeId+"\u0000"+event.factId;
  if(event.type==="assert"){
   if(facts.has(key))throw new Error("fact IDs are immutable and cannot be reused");
   facts.set(key,{fact:structuredClone(event.fact),status:"active",lastEventId:event.eventId});
  }else{
   const current=facts.get(key);
   if(!current||current.status!=="active")throw new Error("cannot change a missing or inactive fact");
   if(event.type==="supersede"){
    const replacement=facts.get(event.scopeId+"\u0000"+event.replacementFactId);
    if(!replacement||replacement.status!=="active")throw new Error("replacement fact must exist before superseding");
    current.status="superseded";
   }else current.status="retracted";
   current.lastEventId=event.eventId;
  }
 }
 return facts;
}
function validateState(data){
 if(!data||typeof data!=="object"||Array.isArray(data)||!Array.isArray(data.events))return false;
 try{project(data.events);return true;}catch{return false;}
}

/**
 * Local provenance-aware memory ledger. Facts are append-only; retraction and
 * supersession add events instead of deleting or mutating the original fact.
 * Retrieval is exact-field filtering, not embeddings or semantic search.
 */
export class UnifiedMemory{
 constructor({filePath,maxEvents=100000,clock=()=>new Date()}={}){
  if(!Number.isInteger(maxEvents)||maxEvents<1)throw new RangeError("maxEvents must be positive");
  if(typeof clock!=="function")throw new TypeError("clock must be a function");
  this.maxEvents=maxEvents;this.clock=clock;
  this.store=new VersionedStateStore({filePath,schemaVersion:1,defaultData:{events:[]},validate:validateState});
  this.queue=Promise.resolve();
 }
 _event({type,scopeId,actorId,factId,reasonCode="fact-recorded",fact,replacementFactId}){
  const event={eventId:randomUUID().toLowerCase(),type,scopeId,actorId,factId,reasonCode,recordedAt:this.clock().toISOString()};
  if(fact!==undefined)event.fact=fact;
  if(replacementFactId!==undefined)event.replacementFactId=replacementFactId;
  return event;
 }
 _enqueue(operation){
  const result=this.queue.then(operation);this.queue=result.catch(()=>{});return result;
 }
 async _load(){
  const loaded=await this.store.load();
  if(loaded.errors.length&&loaded.source==="defaults")throw new Error("Unified memory state is unreadable; refusing to overwrite it");
  if(!validateState(loaded.data))throw new Error("Unified memory integrity validation failed");
  return loaded;
 }
 addFact({scopeId,actorId,fact}={}){
  return this._enqueue(async()=>{
   if(!validId(scopeId)||!validId(actorId))throw new TypeError("scopeId and actorId are required identifiers");
   const loaded=await this._load();
   if(loaded.data.events.length>=this.maxEvents)throw new Error("Unified memory capacity reached");
   const normalized=validateFact(fact,scopeId,this.clock().toISOString());
   const current=project(loaded.data.events);
   if(current.has(scopeId+"\u0000"+normalized.id))throw new Error("fact ID already exists in this scope");
   const event=this._event({type:"assert",scopeId,actorId,factId:normalized.id,fact:normalized});
   await this.store.save({events:[...loaded.data.events,event]});
   return {added:true,factId:normalized.id,scopeId,eventId:event.eventId};
  });
 }
 retractFact(factId,{scopeId,actorId,reasonCode="source-invalidated"}={}){
  return this._enqueue(async()=>{
   if(!validId(scopeId)||!validId(actorId)||!validId(factId)||!validId(reasonCode))throw new TypeError("scopeId, actorId, factId and reasonCode must be identifiers");
   const loaded=await this._load(),current=project(loaded.data.events);
   const item=current.get(scopeId+"\u0000"+factId);
   if(!item||item.status!=="active")return {retracted:false,factId,scopeId};
   if(loaded.data.events.length>=this.maxEvents)throw new Error("Unified memory capacity reached");
   const event=this._event({type:"retract",scopeId,actorId,factId,reasonCode});
   await this.store.save({events:[...loaded.data.events,event]});
   return {retracted:true,factId,scopeId,eventId:event.eventId};
  });
 }
 supersedeFact(previousFactId,{scopeId,actorId,fact,reasonCode="fact-updated"}={}){
  return this._enqueue(async()=>{
   if(!validId(scopeId)||!validId(actorId)||!validId(previousFactId)||!validId(reasonCode))throw new TypeError("scopeId, actorId, previousFactId and reasonCode are required");
   const loaded=await this._load(),current=project(loaded.data.events);
   const previous=current.get(scopeId+"\u0000"+previousFactId);
   if(!previous||previous.status!=="active")throw new Error("previous fact must be active in the requested scope");
   if(loaded.data.events.length+2>this.maxEvents)throw new Error("Unified memory capacity reached");
   const normalized=validateFact(fact,scopeId,this.clock().toISOString());
   if(current.has(scopeId+"\u0000"+normalized.id))throw new Error("replacement fact ID already exists");
   const asserted=this._event({type:"assert",scopeId,actorId,factId:normalized.id,fact:normalized});
   const superseded=this._event({type:"supersede",scopeId,actorId,factId:previousFactId,reasonCode,replacementFactId:normalized.id});
   await this.store.save({events:[...loaded.data.events,asserted,superseded]});
   return {superseded:true,previousFactId,replacementFactId:normalized.id,scopeId};
  });
 }
 async getFact(factId,{scopeId}={}){
  if(!validId(scopeId)||!validId(factId))throw new TypeError("scopeId and factId are required");
  await this.queue;const loaded=await this._load(),item=project(loaded.data.events).get(scopeId+"\u0000"+factId);
  return item?{...structuredClone(item.fact),status:item.status}:null;
 }
 async query({scopeId,subject,predicate,sourceId,status="active",limit=50}={}){
  if(!validId(scopeId))throw new TypeError("scopeId is required");
  for(const [key,value] of Object.entries({subject,predicate,sourceId}))if(value!==undefined&&!validId(value))throw new TypeError(key+" must be an identifier");
  if(!["active","retracted","superseded","all"].includes(status))throw new TypeError("unsupported status filter");
  if(!Number.isInteger(limit)||limit<1||limit>1000)throw new RangeError("limit must be between 1 and 1000");
  await this.queue;const loaded=await this._load(),facts=project(loaded.data.events);
  return [...facts.values()].filter(item=>{
   const f=item.fact;
   return f.scopeId===scopeId&&(status==="all"||item.status===status)&&
    (subject===undefined||f.subject===subject)&&(predicate===undefined||f.predicate===predicate)&&
    (sourceId===undefined||f.sourceId===sourceId);
  }).sort((a,b)=>Date.parse(b.fact.recordedAt)-Date.parse(a.fact.recordedAt)).slice(0,limit)
   .map(item=>({...structuredClone(item.fact),status:item.status}));
 }
 async exportGraph({scopeId}={}){
  if(!validId(scopeId))throw new TypeError("scopeId is required");
  const facts=await this.query({scopeId,status:"active",limit:1000});
  const graph=new KnowledgeGraph();
  for(const fact of facts){
   graph.addEdge({id:fact.id,from:fact.subject,relation:fact.predicate,to:String(fact.value),source:fact.sourceId,confidence:fact.confidence,metadata:{scopeId,factId:fact.id}});
  }
  return graph.toJSON();
 }
 async stats({scopeId}={}){
  if(!validId(scopeId))throw new TypeError("scopeId is required");
  await this.queue;const loaded=await this._load(),facts=project(loaded.data.events);
  const items=[...facts.values()].filter(item=>item.fact.scopeId===scopeId);
  return {total:items.length,active:items.filter(x=>x.status==="active").length,retracted:items.filter(x=>x.status==="retracted").length,superseded:items.filter(x=>x.status==="superseded").length};
 }
}
export default UnifiedMemory;
