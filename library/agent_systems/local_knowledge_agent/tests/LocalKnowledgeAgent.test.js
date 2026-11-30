import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {LocalKnowledgeAgent} from "../index.js";
test("exposes a valid registry contract",()=>{
 assert.equal(LocalKnowledgeAgent.agentInfo.key,"local-knowledge");
 assert.equal(LocalKnowledgeAgent.agentInfo.capabilities["answer-extractive-grounded-qa"],"answerExtractive");
 for(const method of Object.values(LocalKnowledgeAgent.agentInfo.capabilities)) assert.equal(typeof LocalKnowledgeAgent[method],"function");
});
test("searches caller-provided records locally",()=>{
 const result=LocalKnowledgeAgent.search({records:[{id:"a",title:"Truyện Kiều"},{id:"b",title:"Chí Phèo"}],query:"Truyện Kiều"});
 assert.equal(result.meta[0].id,"a");assert.equal(result.source,"local-knowledge");
});
test("follows explicit graph edges",()=>{
 const result=LocalKnowledgeAgent.findRelated({entityId:"work:1",edges:[{from:"work:1",relation:"written_by",to:"author:1"}]});
 assert.equal(result.neighbors[0].entityId,"author:1");
});
test("compares only caller-selected fields",()=>{
 const result=LocalKnowledgeAgent.compareMetadata({left:{title:"A",year:1},right:{title:"A",year:2},fields:["title","year"]});
 assert.equal(result.equal,false);assert.deepEqual(result.differences.map(x=>x.field),["year"]);
});
test("rejects malformed comparison inputs without throwing",()=>{
 assert.equal(LocalKnowledgeAgent.compareMetadata({left:null,right:{},fields:[]}).valid,false);
});

test("extractive QA returns exact source spans and a caller-declared snapshot reference",()=>{
 const content="OpenMind kết hợp component nội bộ để xây dựng quy trình có thể kiểm tra. Mỗi kết quả cần giữ nguồn và dấu vết kiểm chứng.";
 const result=LocalKnowledgeAgent.answerExtractive({
  documents:[{id:"overview",path:"docs/overview.md",content,sha256:createHash("sha256").update(content).digest("hex")}],
  query:"OpenMind component nội bộ",
  snapshotCommit:"d7e1f0ad56aeb82f86ce5d1975786a190aba6c39",
  minQueryCoverage:1
 });
 assert.equal(result.status,"completed");
 assert.equal(result.mode,"extractive-heuristic");
 assert.equal(result.uncertainty.semanticEntailmentChecked,false);
 assert.equal(result.sources[0].snapshotReferenceStatus,"caller-declared-not-verified");
 for(const claim of result.claims) {
  const ref=claim.evidenceRefs[0],source=result.sources.find(item=>item.id===ref.sourceId);
  const span=source.spans[ref.spanIndex];
  assert.equal(content.slice(span.start,span.end),claim.text);
  assert.equal(span.quote,claim.text);
 }
});

test("extractive QA abstains when the corpus does not cover the query",()=>{
 const content="OpenMind sử dụng component nội bộ và kiểm thử có giới hạn.";
 const result=LocalKnowledgeAgent.answerExtractive({
  documents:[{id:"overview",path:"docs/overview.md",content,sha256:createHash("sha256").update(content).digest("hex")}],
  query:"quantum superconducting",
  snapshotCommit:"d7e1f0ad56aeb82f86ce5d1975786a190aba6c39"
 });
 assert.equal(result.status,"needs_input");
 assert.equal(result.code,"EVIDENCE_INSUFFICIENT");
 assert.deepEqual(result.claims,[]);
 assert.deepEqual(result.sources,[]);
 assert.equal(result.uncertainty.abstained,true);
});

test("extractive QA blocks mismatched source hashes and unsafe paths",()=>{
 const content="OpenMind dùng kiểm thử cục bộ.";
 const hash=createHash("sha256").update(content).digest("hex");
 const base={id:"overview",path:"docs/overview.md",content,sha256:hash};
 const mismatch=LocalKnowledgeAgent.answerExtractive({
  documents:[{...base,sha256:"0".repeat(64)}],query:"OpenMind",
  snapshotCommit:"d7e1f0ad56aeb82f86ce5d1975786a190aba6c39"
 });
 assert.equal(mismatch.status,"blocked");
 assert.equal(mismatch.code,"SOURCE_HASH_MISMATCH");
 const unsafe=LocalKnowledgeAgent.answerExtractive({
  documents:[{...base,path:"../secrets.txt"}],query:"OpenMind",
  snapshotCommit:"d7e1f0ad56aeb82f86ce5d1975786a190aba6c39"
 });
 assert.equal(unsafe.status,"blocked");
 assert.equal(unsafe.code,"INVALID_SOURCE_PATH");
});
