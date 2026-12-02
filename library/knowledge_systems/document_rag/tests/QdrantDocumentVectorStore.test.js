import test from "node:test";
import assert from "node:assert/strict";
import {QdrantDocumentVectorStore} from "../qdrant-store.js";

const chunkId="a".repeat(64);
const tenantId="tenant-1",documentId="doc-1";
function response(payload){return {ok:true,status:200,json:async()=>payload};}

test("Qdrant store writes scoped payloads and searches with tenant filters",async()=>{
 const calls=[];
 const store=new QdrantDocumentVectorStore({
  baseURL:"http://127.0.0.1:6333",collection:"openmind_docs",
  fetchImpl:async(url,options)=>{calls.push({url,options});if(url.endsWith("/points/search"))return response({status:"ok",result:[{id:"point",score:0.91,payload:{chunkId,tenantId,documentId,title:"Notes",text:"grounded text",sourceUri:"library://notes"}}]});return response({status:"ok",result:{operation_id:1}});}
 });
 await store.upsertMany([{id:chunkId,vector:[0.1,0.2],metadata:{tenantId,documentId,title:"Notes",text:"grounded text"}}]);
 const matches=await store.search([0.1,0.2],{tenantId,documentId,limit:3});
 assert.equal(matches[0].id,chunkId);
 assert.equal(matches[0].metadata.tenantId,tenantId);
 const body=JSON.parse(calls[1].options.body);
 assert.deepEqual(body.filter.must,[{key:"tenantId",match:{value:tenantId}},{key:"documentId",match:{value:documentId}}]);
});

test("Qdrant document deletion is scoped to tenant and document",async()=>{
 let body;
 const store=new QdrantDocumentVectorStore({
  baseURL:"http://localhost:6333",
  fetchImpl:async(url,options)=>{body=JSON.parse(options.body);return response({status:"ok",result:{operation_id:2}});}
 });
 await store.deleteDocument({tenantId,documentId});
 assert.deepEqual(body.filter.must,[{key:"tenantId",match:{value:tenantId}},{key:"documentId",match:{value:documentId}}]);
});

test("Qdrant adapter rejects insecure remote endpoints",()=>{
 assert.throws(()=>new QdrantDocumentVectorStore({baseURL:"http://qdrant.example.com"}),TypeError);
 assert.throws(()=>new QdrantDocumentVectorStore({baseURL:"https://user:pass@qdrant.example.com"}),TypeError);
});

test("Qdrant readiness checks collection health and configured embedding dimensions",async()=>{
 const store=new QdrantDocumentVectorStore({
  baseURL:"http://localhost:6333",vectorSize:768,
  fetchImpl:async()=>response({status:"ok",result:{status:"green",config:{params:{vectors:{size:768,distance:"Cosine"}}}}})
 });
 assert.equal((await store.healthCheck()).ok,true);
 const mismatch=new QdrantDocumentVectorStore({
  baseURL:"http://localhost:6333",vectorSize:1024,
  fetchImpl:async()=>response({status:"ok",result:{status:"green",config:{params:{vectors:{size:768}}}}})
 });
 assert.equal((await mismatch.healthCheck()).code,"QDRANT_VECTOR_SIZE_MISMATCH");
});
