import {createHash} from "node:crypto";

const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const safeId=value=>typeof value==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(value);
const digest=value=>createHash("sha256").update(value).digest("hex");

/** Split normalized plain text into bounded, overlapping chunks with normalized-text offsets. */
export function chunkDocumentText(text,{chunkSize=1200,overlap=160,maxChunks=2000}={}){
 if(typeof text!=="string"||!text.trim())throw new TypeError("document text is required");
 if(text.length>2_000_000)throw new RangeError("document text exceeds the 2 MB character budget");
 if(!Number.isInteger(chunkSize)||chunkSize<128||chunkSize>10000)throw new RangeError("chunkSize must be between 128 and 10000");
 if(!Number.isInteger(overlap)||overlap<0||overlap>=chunkSize)throw new RangeError("overlap must be smaller than chunkSize");
 if(!Number.isInteger(maxChunks)||maxChunks<1||maxChunks>10000)throw new RangeError("maxChunks is invalid");
 const normalized=text.replace(/\r\n?/g,"\n").trim();
 const chunks=[];
 let start=0;
 while(start<normalized.length){
  let end=Math.min(start+chunkSize,normalized.length);
  if(end<normalized.length){
   const boundary=normalized.lastIndexOf("\n",end);
   const sentence=normalized.lastIndexOf(". ",end);
   const split=Math.max(boundary,sentence);
   if(split>start+Math.floor(chunkSize*0.55))end=split+1;
  }
  const content=normalized.slice(start,end).trim();
  if(content)chunks.push({text:content,start,end});
  if(chunks.length>maxChunks)throw new RangeError("document produces too many chunks");
  if(end>=normalized.length)break;
  start=Math.max(start+1,end-overlap);
 }
 return chunks;
}

/**
 * Tenant-scoped retrieval pipeline. The embedder and vector store are injected;
 * this module never downloads models, opens files, or silently persists data.
 */
export class DocumentRagPipeline{
 constructor({embed,vectorStore,chunkSize=1200,overlap=160,maxChunks=2000,maxQueryLength=4000}={}){
  if(typeof embed!=="function")throw new TypeError("host embedding function is required");
  if(!isRecord(vectorStore)||typeof vectorStore.upsertMany!=="function"||typeof vectorStore.search!=="function"||
    (typeof vectorStore.deleteMany!=="function"&&typeof vectorStore.deleteDocument!=="function")){
   throw new TypeError("vectorStore must implement upsertMany(), search() and document deletion");
  }
  this.embed=embed;this.vectorStore=vectorStore;this.chunkOptions={chunkSize,overlap,maxChunks};this.maxQueryLength=maxQueryLength;
 }
 async ingest({tenantId,documentId,title,text,sourceUri=null,signal=null}={}){
  if(!safeId(tenantId)||!safeId(documentId))return {ok:false,status:"rejected",code:"INVALID_DOCUMENT_SCOPE"};
  if(typeof title!=="string"||!title.trim()||title.length>512)return {ok:false,status:"rejected",code:"INVALID_DOCUMENT_TITLE"};
  if(sourceUri!==null&&(typeof sourceUri!=="string"||sourceUri.length>2048))return {ok:false,status:"rejected",code:"INVALID_SOURCE_URI"};
  if(signal?.aborted)return {ok:false,status:"cancelled",code:"REQUEST_CANCELLED"};
  let chunks;
  try{chunks=chunkDocumentText(text,this.chunkOptions);}catch(error){return {ok:false,status:"rejected",code:"INVALID_DOCUMENT_TEXT",message:error.message};}
  let vectors;
  try{vectors=await this.embed(chunks.map(item=>item.text),{tenantId,documentId,signal});}catch{return {ok:false,status:"failed",code:"EMBEDDING_FAILED"};}
  if(signal?.aborted)return {ok:false,status:"cancelled",code:"REQUEST_CANCELLED"};
  if(!Array.isArray(vectors)||vectors.length!==chunks.length||vectors.some(vector=>!Array.isArray(vector)||!vector.length||vector.some(value=>!Number.isFinite(value)))){
   return {ok:false,status:"failed",code:"INVALID_EMBEDDING_OUTPUT"};
  }
  const records=chunks.map((chunk,index)=>{
   const id=digest(tenantId+"\0"+documentId+"\0"+index+"\0"+chunk.text);
   return {id,vector:vectors[index],metadata:{
    tenantId,documentId,title:title.trim(),sourceUri,chunkIndex:index,
    startOffset:chunk.start,endOffset:chunk.end,text:chunk.text,
    contentDigest:digest(chunk.text)
   }};
  });
  try{for(let offset=0;offset<records.length;offset+=1000)await this.vectorStore.upsertMany(records.slice(offset,offset+1000),{signal});}
  catch{return {ok:false,status:"failed",code:"VECTOR_STORE_WRITE_FAILED"};}
  return {ok:true,status:"completed",tenantId,documentId,chunkCount:records.length,contentDigest:digest(chunks.map(item=>item.text).join("\n"))};
 }
 async search({tenantId,query,limit=5,documentId=null,signal=null}={}){
  if(!safeId(tenantId))return {ok:false,status:"rejected",code:"INVALID_DOCUMENT_SCOPE"};
  if(typeof query!=="string"||!query.trim()||query.length>this.maxQueryLength)return {ok:false,status:"rejected",code:"INVALID_SEARCH_QUERY"};
  if(!Number.isInteger(limit)||limit<1||limit>20)return {ok:false,status:"rejected",code:"INVALID_SEARCH_LIMIT"};
  if(documentId!==null&&!safeId(documentId))return {ok:false,status:"rejected",code:"INVALID_DOCUMENT_ID"};
  if(signal?.aborted)return {ok:false,status:"cancelled",code:"REQUEST_CANCELLED"};
  let vectors;
  try{vectors=await this.embed([query.trim()],{tenantId,query:true,signal});}catch{return {ok:false,status:"failed",code:"QUERY_EMBEDDING_FAILED"};}
  const vector=Array.isArray(vectors)&&vectors.length===1?vectors[0]:null;
  if(!Array.isArray(vector)||!vector.length||vector.some(value=>!Number.isFinite(value)))return {ok:false,status:"failed",code:"INVALID_QUERY_EMBEDDING"};
  let matches;
  try{matches=await this.vectorStore.search(vector,{limit,tenantId,documentId,filter:metadata=>metadata?.tenantId===tenantId&&(documentId===null||metadata.documentId===documentId),signal});}
  catch{return {ok:false,status:"failed",code:"VECTOR_SEARCH_FAILED"};}
  if(signal?.aborted)return {ok:false,status:"cancelled",code:"REQUEST_CANCELLED"};
  return {ok:true,status:"completed",tenantId,matches:(Array.isArray(matches)?matches:[])
   .filter(item=>item?.metadata?.tenantId===tenantId&&(documentId===null||item.metadata.documentId===documentId))
   .map(item=>({
    score:item.score,documentId:item.metadata.documentId,title:item.metadata.title,
    sourceUri:item.metadata.sourceUri,chunkIndex:item.metadata.chunkIndex,
    text:item.metadata.text,contentDigest:item.metadata.contentDigest
   }))};
 }
 async removeDocument({tenantId,documentId,signal=null}={}){
  if(!safeId(tenantId)||!safeId(documentId))return {ok:false,status:"rejected",code:"INVALID_DOCUMENT_SCOPE"};
  try{
   const removed=typeof this.vectorStore.deleteDocument==="function"
    ?await this.vectorStore.deleteDocument({tenantId,documentId,signal})
    :await this.vectorStore.deleteMany({filter:metadata=>metadata?.tenantId===tenantId&&metadata?.documentId===documentId});
   return {ok:true,status:"completed",tenantId,documentId,removed:Number.isInteger(removed)?removed:null};
  }catch{return {ok:false,status:"failed",code:"VECTOR_STORE_DELETE_FAILED"};}
 }
}

/** Adapter for the repository's VectorSimilarityIndex. It remains in-memory. */
export function createInMemoryDocumentVectorStore(index){
 if(!index||typeof index.addMany!=="function"||typeof index.search!=="function"||typeof index.remove!=="function")throw new TypeError("VectorSimilarityIndex-compatible index is required");
 return {
  async upsertMany(records){index.addMany(records);return records.length;},
  async search(vector,{limit=5,filter=null}={}){return index.search(vector,{limit,filter});},
  async deleteMany({filter}={}){
   if(typeof filter!=="function")throw new TypeError("delete filter is required");
   const ids=[];
   for(const item of index.records?.values?.()||[])if(filter(item.metadata,item.id))ids.push(item.id);
   ids.forEach(id=>index.remove(id));
   return ids.length;
  },
  async deleteDocument({tenantId,documentId}={}){
   return this.deleteMany({filter:metadata=>metadata?.tenantId===tenantId&&metadata?.documentId===documentId});
  }
 };
}

export {QdrantDocumentVectorStore} from "./qdrant-store.js";


/** Stable, non-reversible tenant key shared by document ingestion and retrieval. */
export function documentTenantKey(principal){
 const scope=principal?.scopeId||principal?.tenantId||principal?.id;
 if(typeof scope!=="string"||!scope.trim())throw new TypeError("trusted tenant scope is required");
 return digest("openmind-document-rag-tenant\0"+scope);
}

/** Convert indexed document chunks into bounded context for UnifiedRuntime. */
export function createDocumentRagContextRetriever(rag,{
 limit=5,minScore=0.2,maxContextChars=12000,shouldRetrieve=()=>true
}={}){
 if(!rag||typeof rag.search!=="function")throw new TypeError("DocumentRagPipeline-compatible instance is required");
 if(!Number.isInteger(limit)||limit<1||limit>20)throw new RangeError("limit is invalid");
 if(minScore!==null&&(!Number.isFinite(minScore)||minScore<0||minScore>1))throw new RangeError("minScore is invalid");
 if(!Number.isInteger(maxContextChars)||maxContextChars<512||maxContextChars>50000)throw new RangeError("maxContextChars is invalid");
 if(typeof shouldRetrieve!=="function")throw new TypeError("shouldRetrieve must be a function");
 return Object.freeze({
  async retrieve({query,principal,signal=null}={}){
   if(typeof query!=="string"||!query.trim())return {ok:true,matches:[]};
   if(!isRecord(principal))return {ok:false,status:"denied",code:"RAG_TRUSTED_PRINCIPAL_REQUIRED"};
   let allowed=false;
   try{allowed=await shouldRetrieve({query,principal})!==false;}catch{return {ok:false,status:"failed",code:"RAG_RETRIEVAL_POLICY_FAILED"};}
   if(!allowed)return {ok:true,matches:[]};
   let tenantId;
   try{tenantId=documentTenantKey(principal);}catch{return {ok:false,status:"denied",code:"RAG_TENANT_SCOPE_REQUIRED"};}
   const result=await rag.search({tenantId,query,limit,signal});
   if(!result?.ok)return {ok:false,status:result?.status||"failed",code:result?.code||"RAG_SEARCH_FAILED"};
   let remaining=maxContextChars;
   const matches=[];
   for(const item of result.matches||[]){
    if(minScore!==null&&Number.isFinite(item.score)&&item.score<minScore)continue;
    if(typeof item.text!=="string"||!item.text.trim()||remaining<=0)continue;
    const text=item.text.slice(0,remaining);
    remaining-=text.length;
    matches.push({
     score:item.score,title:item.title,sourceUri:item.sourceUri,
     documentId:item.documentId,chunkIndex:item.chunkIndex,text,
     contentDigest:item.contentDigest
    });
   }
   return {ok:true,matches};
  }
 });
}

/** Ingest a tenant-owned uploaded document after the existing media router extracts text. */
export function createMediaAssetRagIngestor({rag,mediaRouter}={}){
 if(!rag||typeof rag.ingest!=="function")throw new TypeError("DocumentRagPipeline-compatible instance is required");
 if(!mediaRouter||typeof mediaRouter.processAssetPart!=="function")throw new TypeError("MediaCapabilityRouter-compatible instance is required");
 return async function ingestDocument({asset,principal,requestId,title=null,sourceUri=null,signal=null}={}){
  if(!isRecord(asset)||asset.type!=="asset_ref"||asset.mediaType!=="document"||typeof asset.assetId!=="string"){
   return {ok:false,status:"rejected",code:"RAG_DOCUMENT_ASSET_REQUIRED"};
  }
  if(!isRecord(principal)||typeof requestId!=="string"||!requestId.trim())return {ok:false,status:"denied",code:"RAG_TRUSTED_REQUEST_REQUIRED"};
  let tenantId;
  try{tenantId=documentTenantKey(principal);}catch{return {ok:false,status:"denied",code:"RAG_TENANT_SCOPE_REQUIRED"};}
  const extracted=await mediaRouter.processAssetPart({part:asset,principal,requestId,signal});
  if(!extracted?.ok||typeof extracted.text!=="string")return {ok:false,status:extracted?.status||"failed",code:extracted?.code||"RAG_DOCUMENT_EXTRACTION_FAILED"};
  return rag.ingest({
   tenantId,documentId:asset.assetId,
   title:typeof title==="string"&&title.trim()?title:("Tài liệu "+asset.assetId),
   text:extracted.text,
   sourceUri:typeof sourceUri==="string"?sourceUri:("asset://"+asset.assetId),
   signal
  });
};
}
