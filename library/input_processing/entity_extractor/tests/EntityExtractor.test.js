import test from "node:test";
import assert from "node:assert/strict";
import {EntityExtractor} from "../index.js";
const records=[
 {id:"work-1",title:"Truyện Kiều",aliases:["Đoạn trường tân thanh"],type:"work"},
 {id:"author-1",name:"Nguyễn Du",aliases:["Tố Như"],type:"author"}
];
test("extracts names and aliases from local records",()=>{
 const matches=new EntityExtractor(records).extract("Tác giả Tố Như viết Truyện Kiều");
 assert.deepEqual(matches.map(item=>item.id),["author-1","work-1"]);
});
test("prefers longest phrase at the same position",()=>{
 const extractor=new EntityExtractor([{id:"a",title:"Truyện"},{id:"b",title:"Truyện Kiều"}]);
 assert.equal(extractor.extract("Truyện Kiều")[0].id,"b");
});
test("does not return duplicate entity IDs twice",()=>{
 const matches=new EntityExtractor(records).extract("Truyện Kiều và Đoạn trường tân thanh");
 assert.equal(matches.length,1);assert.equal(matches[0].id,"work-1");
});
test("supports index replacement and handles empty or malformed input",()=>{
 const extractor=new EntityExtractor(records);extractor.setRecords([{id:"new",title:"Tác phẩm mới"}]);
 assert.equal(extractor.extract("Tác phẩm mới")[0].id,"new");assert.deepEqual(extractor.extract(""),[]);
});
test("respects maximum phrase length and result limit",()=>{
 const extractor=new EntityExtractor([{id:"long",title:"Tác phẩm văn học Việt Nam"},{id:"other",title:"Văn học"}],{maxPhraseTokens:2});
 assert.equal(extractor.extract("Tác phẩm văn học Việt Nam").length,1);
});