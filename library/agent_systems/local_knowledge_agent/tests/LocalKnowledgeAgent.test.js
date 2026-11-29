import test from "node:test";
import assert from "node:assert/strict";
import {LocalKnowledgeAgent} from "../index.js";
test("exposes a valid registry contract",()=>{
 assert.equal(LocalKnowledgeAgent.agentInfo.key,"local-knowledge");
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