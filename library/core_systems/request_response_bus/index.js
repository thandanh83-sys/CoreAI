function validateType(type){if(typeof type!=="string"||!type.trim())throw new TypeError("message type must be a non-empty string");return type.trim();}
export function createBroadcastChannelTransport(channelName="coreai-runtime",Channel=globalThis.BroadcastChannel) {
 if(typeof Channel!=="function") throw new Error("BroadcastChannel is not available in this runtime");
 const channel=new Channel(channelName),listeners=new Set();
 const receive=event=>{for(const listener of [...listeners]){try{listener(event.data);}catch{/* One listener cannot block others. */}}};
 if(typeof channel.addEventListener==="function") channel.addEventListener("message",receive); else channel.onmessage=receive;
 return {
  send(message){channel.postMessage(message);},
  subscribe(listener){if(typeof listener!=="function")throw new TypeError("listener must be a function");listeners.add(listener);return()=>listeners.delete(listener);},
  close(){listeners.clear();channel.close();}
 };
}
export class RequestResponseBus {
 constructor({transport,nodeId="node-"+Math.random().toString(36).slice(2),timeoutMs=5000,maxPendingRequests=100,now=()=>Date.now()}={}) {
  if(!transport||typeof transport.send!=="function"||typeof transport.subscribe!=="function") throw new TypeError("transport must implement send() and subscribe()");
  this.transport=transport;this.nodeId=nodeId;this.timeoutMs=timeoutMs;this.maxPendingRequests=maxPendingRequests;this.now=now;
  this.sequence=0;this.pending=new Map();this.eventHandlers=new Map();this.requestHandlers=new Map();this.closed=false;
  this.unsubscribeTransport=transport.subscribe(message=>this._receive(message));
 }
 _send(message){if(this.closed)throw new Error("bus is closed");this.transport.send(message);}
 publish(type,data,to="all"){this._send({kind:"event",type:validateType(type),data,from:this.nodeId,to});}
 subscribe(type,handler){
  const key=validateType(type);if(typeof handler!=="function")throw new TypeError("handler must be a function");
  if(!this.eventHandlers.has(key))this.eventHandlers.set(key,new Set());
  const bucket=this.eventHandlers.get(key);bucket.add(handler);let active=true;
  return()=>{if(!active)return false;active=false;const removed=bucket.delete(handler);if(!bucket.size)this.eventHandlers.delete(key);return removed;};
 }
 onRequest(type,handler){
  const key=validateType(type);if(typeof handler!=="function")throw new TypeError("handler must be a function");
  if(!this.requestHandlers.has(key))this.requestHandlers.set(key,new Set());
  const bucket=this.requestHandlers.get(key);bucket.add(handler);let active=true;
  return()=>{if(!active)return false;active=false;const removed=bucket.delete(handler);if(!bucket.size)this.requestHandlers.delete(key);return removed;};
 }
 request(type,data,{to="all",timeoutMs=this.timeoutMs}={}) {
  const key=validateType(type);
  if(this.closed)return Promise.reject(new Error("bus is closed"));
  if(this.pending.size>=this.maxPendingRequests)return Promise.reject(new Error("maximum pending requests reached"));
  if(!Number.isFinite(timeoutMs)||timeoutMs<0)return Promise.reject(new RangeError("timeoutMs must be non-negative"));
  const requestId=this.nodeId+"-"+this.now().toString(36)+"-"+(++this.sequence).toString(36);
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{this.pending.delete(requestId);resolve(null);},timeoutMs);
   this.pending.set(requestId,{resolve,reject,timer});
   try{this._send({kind:"request",type:key,data,from:this.nodeId,to,requestId});}
   catch(error){clearTimeout(timer);this.pending.delete(requestId);reject(error);}
  });
 }
 respond(requestId,data,to="all"){
  if(typeof requestId!=="string"||!requestId)throw new TypeError("requestId must be a non-empty string");
  this._send({kind:"response",type:"response",data,from:this.nodeId,to,requestId});
 }
 _receive(message){
  if(this.closed||!message||typeof message!=="object")return;
  if(message.from===this.nodeId)return;
  if(message.to&&message.to!=="all"&&message.to!==this.nodeId)return;
  if(message.kind==="response"&&typeof message.requestId==="string"){
   const pending=this.pending.get(message.requestId);if(!pending)return;
   clearTimeout(pending.timer);this.pending.delete(message.requestId);pending.resolve(message.data);return;
  }
  if(typeof message.type!=="string"||!message.type)return;
  if(message.kind==="event"){
   for(const handler of [...(this.eventHandlers.get(message.type)||[])]){try{handler(message.data,message);}catch{/* Isolate subscriber failures. */}}
  } else if(message.kind==="request"){
   for(const handler of [...(this.requestHandlers.get(message.type)||[])]) {
    try{handler(message.data,{message,respond:data=>this.respond(message.requestId,data,message.from)});}catch{/* Request handler failures are isolated; caller may time out. */}
   }
  }
 }
 close({closeTransport=false}={}){
  if(this.closed)return false;this.closed=true;
  if(typeof this.unsubscribeTransport==="function")this.unsubscribeTransport();
  for(const pending of this.pending.values()){clearTimeout(pending.timer);pending.resolve(null);}
  this.pending.clear();this.eventHandlers.clear();this.requestHandlers.clear();
  if(closeTransport&&typeof this.transport.close==="function")this.transport.close();
  return true;
 }
 stats(){return {nodeId:this.nodeId,pendingRequests:this.pending.size,eventTypes:this.eventHandlers.size,requestTypes:this.requestHandlers.size,closed:this.closed};}
}
export default RequestResponseBus;