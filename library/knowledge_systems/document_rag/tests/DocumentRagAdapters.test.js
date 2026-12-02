import test from "node:test";
import assert from "node:assert/strict";
import {createDocumentRagContextRetriever,createMediaAssetRagIngestor,documentTenantKey} from "../index.js";

test("document retrieval uses the trusted tenant scope and returns bounded source passages",async()=>{
 let request;
 const rag={search:async input=>{request=input;return {ok:true,matches:[
  {score:0.9,title:"A",sourceUri:"asset://a",documentId:"a",chunkIndex:0,text:"source one"},
  {score:0.1,title:"B",sourceUri:"asset://b",documentId:"b",chunkIndex:0,text:"low score"}
 ]};}};
 const retriever=createDocumentRagContextRetriever(rag,{minScore:0.2,maxContextChars:512});
 const principal={id:"user-1",tenantId:"tenant-1",scopeId:"scope-1"};
 const result=await retriever.retrieve({query:"What is in my notes?",principal});
 assert.equal(result.ok,true);
 assert.equal(request.tenantId,documentTenantKey(principal));
 assert.equal(result.matches.length,1);
 assert.equal(result.matches[0].sourceUri,"asset://a");
});

test("document ingestion extracts through the media router before storing tenant-scoped vectors",async()=>{
 let extractedInput,storedInput;
 const rag={ingest:async input=>{storedInput=input;return {ok:true,status:"completed",chunkCount:2};}};
 const mediaRouter={processAssetPart:async input=>{extractedInput=input;return {ok:true,text:"Extracted document body"};}};
 const ingest=createMediaAssetRagIngestor({rag,mediaRouter});
 const principal={id:"user-1",tenantId:"tenant-1"};
 const result=await ingest({
  asset:{type:"asset_ref",assetId:"00000000-0000-4000-8000-000000000001",mediaType:"document",fileName:"notes.txt"},
  principal,requestId:"request-123",title:"Notes"
 });
 assert.equal(result.ok,true);
 assert.equal(extractedInput.part.fileName,"notes.txt");
 assert.equal(storedInput.tenantId,documentTenantKey(principal));
 assert.equal(storedInput.title,"Notes");
 assert.equal(storedInput.text,"Extracted document body");
});
