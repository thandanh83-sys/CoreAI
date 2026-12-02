import test from "node:test";
import assert from "node:assert/strict";
import {DocumentRagPipeline,chunkDocumentText,createInMemoryDocumentVectorStore} from "../index.js";
import {VectorSimilarityIndex} from "../../vector_similarity_index/index.js";

test("chunker enforces bounded overlapping chunks and preserves offsets",()=>{
 const chunks=chunkDocumentText("A".repeat(300),{chunkSize:128,overlap:20});
 assert.ok(chunks.length>1);
 assert.equal(chunks[0].start,0);
 assert.ok(chunks[1].start<chunks[0].end);
 assert.throws(()=>chunkDocumentText("x",{chunkSize:10}),RangeError);
});

test("RAG ingestion and retrieval are scoped to a tenant and cite source metadata",async()=>{
 const index=new VectorSimilarityIndex();
 const store=createInMemoryDocumentVectorStore(index);
 const embed=async texts=>texts.map(text=>[text.toLowerCase().includes("vật lý")?1:0,text.length/1000]);
 const rag=new DocumentRagPipeline({embed,vectorStore:store,chunkSize:128,overlap:16});
 const ingested=await rag.ingest({tenantId:"tenant-a",documentId:"physics-notes",title:"Ghi chú Vật lý",sourceUri:"library://physics",text:"Vật lý nghiên cứu vật chất và năng lượng. ".repeat(8)});
 assert.equal(ingested.ok,true);
 const found=await rag.search({tenantId:"tenant-a",query:"vật lý",limit:3});
 assert.equal(found.ok,true);
 assert.ok(found.matches.length>0);
 assert.equal(found.matches[0].documentId,"physics-notes");
 assert.equal(found.matches[0].sourceUri,"library://physics");
 const isolated=await rag.search({tenantId:"tenant-b",query:"vật lý",limit:3});
 assert.deepEqual(isolated.matches,[]);
 const removed=await rag.removeDocument({tenantId:"tenant-a",documentId:"physics-notes"});
 assert.equal(removed.ok,true);
 assert.equal(removed.removed,ingested.chunkCount);
});

test("RAG rejects invalid scope and never accepts unscoped search",async()=>{
 const rag=new DocumentRagPipeline({embed:async xs=>xs.map(()=>[1,0]),vectorStore:createInMemoryDocumentVectorStore(new VectorSimilarityIndex())});
 assert.equal((await rag.search({tenantId:"",query:"hello"})).code,"INVALID_DOCUMENT_SCOPE");
 assert.equal((await rag.ingest({tenantId:"tenant-a",documentId:"../secret",title:"x",text:"y"})).code,"INVALID_DOCUMENT_SCOPE");
});
