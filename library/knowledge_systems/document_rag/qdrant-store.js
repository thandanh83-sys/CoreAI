const ID=/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/;
function normalizeBaseURL(value){
 if(typeof value!=="string"||!value.trim())throw new TypeError("Qdrant baseURL is required");
 const url=new URL(value);
 if(!["http:","https:"].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw new TypeError("Qdrant URL must be http(s) without credentials, query or fragment");
 const loopback=new Set(["localhost","127.0.0.1","::1","[::1]"]);
 if(url.protocol==="http:"&&!loopback.has(url.hostname))throw new TypeError("remote Qdrant endpoints must use HTTPS");
 return url.toString().replace(/\/+$/,"");
}
function pointId(value){
 if(typeof value!=="string"||!/^[a-f0-9]{64}$/i.test(value))throw new TypeError("RAG chunk IDs must be SHA-256 hex strings");
 const chars=value.slice(0,32).split("");
 chars[12]="5";
 chars[16]=(parseInt(chars[16],16)&3|8).toString(16);
 const hex=chars.join("");
 return hex.slice(0,8)+"-"+hex.slice(8,12)+"-"+hex.slice(12,16)+"-"+hex.slice(16,20)+"-"+hex.slice(20);
}
function coded(code){const error=new Error(code);error.code=code;return error;}

/** Durable Qdrant adapter. Collection creation and embedding-model lifecycle stay host-managed. */
export class QdrantDocumentVectorStore{
 constructor({baseURL,collection="openmind_documents",apiKey=null,fetchImpl=globalThis.fetch,timeoutMs=15000,maxResults=10000}={}){
  this.baseURL=normalizeBaseURL(baseURL);
  if(typeof collection!=="string"||!/^[_a-zA-Z0-9-]{1,128}$/.test(collection))throw new TypeError("Qdrant collection name is invalid");
  if(apiKey!==null&&(typeof apiKey!=="string"||!apiKey.trim()))throw new TypeError("apiKey must be null or non-empty");
  if(typeof fetchImpl!=="function")throw new TypeError("fetchImpl is required");
  if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>120000)throw new RangeError("timeoutMs is invalid");
  if(!Number.isInteger(maxResults)||maxResults<1||maxResults>50000)throw new RangeError("maxResults is invalid");
  if(vectorSize!==null&&(!Number.isInteger(vectorSize)||vectorSize<1||vectorSize>65536))throw new RangeError("vectorSize is invalid");
  this.collection=collection;this.apiKey=apiKey;this.fetchImpl=fetchImpl;this.timeoutMs=timeoutMs;this.maxResults=maxResults;this.vectorSize=vectorSize;
 }
 async request(path,{method="POST",body=null,signal=null}={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),this.timeoutMs);
  const abort=()=>controller.abort();
  if(signal?.aborted)controller.abort();else signal?.addEventListener("abort",abort,{once:true});
  try{
   const response=await this.fetchImpl(this.baseURL+path,{method,redirect:"error",signal:controller.signal,
    headers:{accept:"application/json",...(body?{"content-type":"application/json"}:{}),...(this.apiKey?{"api-key":this.apiKey}:{})},
    ...(body?{body:JSON.stringify(body)}:{})
   });
   if(!response.ok)throw coded("QDRANT_HTTP_ERROR");
   const payload=await response.json();
   if(payload?.status!=="ok"&&payload?.result===undefined)throw coded("QDRANT_INVALID_RESPONSE");
   return payload.result??payload;
  }finally{clearTimeout(timer);signal?.removeEventListener("abort",abort);}
 }
 async upsertMany(records,{signal=null}={}){
  if(!Array.isArray(records)||records.length<1||records.length>1000)throw new TypeError("upsertMany requires 1-1000 records");
  const points=records.map(record=>{
   if(!record||typeof record.id!=="string"||!Array.isArray(record.vector)||!record.vector.length||record.vector.some(x=>!Number.isFinite(x))||!record.metadata||typeof record.metadata.tenantId!=="string"||!ID.test(record.metadata.tenantId)||typeof record.metadata.documentId!=="string"||!ID.test(record.metadata.documentId))throw new TypeError("invalid tenant-scoped vector record");
   return {id:pointId(record.id),vector:record.vector,payload:{...record.metadata,chunkId:record.id}};
  });
  await this.request("/collections/"+encodeURIComponent(this.collection)+"/points?wait=true",{body:{points},signal});
  return points.length;
 }
 async search(vector,{limit=5,tenantId,documentId=null,filter=null,signal=null}={}){
  if(!Array.isArray(vector)||!vector.length||vector.some(x=>!Number.isFinite(x))||!ID.test(tenantId||""))throw new TypeError("query vector and tenantId are required");
  if(!Number.isInteger(limit)||limit<1||limit>20)throw new RangeError("limit must be between 1 and 20");
  if(documentId!==null&&!ID.test(documentId))throw new TypeError("documentId is invalid");
  const must=[{key:"tenantId",match:{value:tenantId}}];
  if(documentId!==null)must.push({key:"documentId",match:{value:documentId}});
  const result=await this.request("/collections/"+encodeURIComponent(this.collection)+"/points/search",{
   body:{vector,limit:Math.min(limit,this.maxResults),with_payload:true,with_vector:false,filter:{must}},signal
  });
  const matches=Array.isArray(result)?result:[];
  return matches.filter(item=>item&&item.payload&&item.payload.tenantId===tenantId&&(documentId===null||item.payload.documentId===documentId))
   .map(item=>({id:item.payload.chunkId,score:item.score,metadata:item.payload}))
   .filter(item=>!filter||filter(item.metadata,item.id));
 }
 async healthCheck({signal=null}={}){
  try{
   const info=await this.request("/collections/"+encodeURIComponent(this.collection),{method:"GET",signal});
   const vectors=info?.config?.params?.vectors;
   const size=Number.isInteger(vectors?.size)?vectors.size:null;
   if(!info||info.status!=="green")return {ok:false,status:"collection_not_green",code:"QDRANT_COLLECTION_UNAVAILABLE"};
   if(vectors?.distance&&vectors.distance!=="Cosine")return {ok:false,status:"distance_mismatch",code:"QDRANT_DISTANCE_MISMATCH"};
   if(this.vectorSize!==null&&size!==this.vectorSize)return {ok:false,status:"vector_size_mismatch",code:"QDRANT_VECTOR_SIZE_MISMATCH"};
   return {ok:true,status:"ready",collection:this.collection,vectorSize:size};
  }catch{return {ok:false,status:"unavailable",code:"QDRANT_UNAVAILABLE"};}
 }
 async deleteDocument({tenantId,documentId,signal=null}={}){
  if(!ID.test(tenantId||"")||!ID.test(documentId||""))throw new TypeError("tenantId and documentId are required");
  const result=await this.request("/collections/"+encodeURIComponent(this.collection)+"/points/delete?wait=true",{
   body:{filter:{must:[{key:"tenantId",match:{value:tenantId}},{key:"documentId",match:{value:documentId}}]}},signal
  });
  return null;
 }
}
