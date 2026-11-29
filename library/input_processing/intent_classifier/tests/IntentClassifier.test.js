import test from "node:test";
import assert from "node:assert/strict";
import {IntentClassifier} from "../index.js";
test("classifies configured Vietnamese action phrases",()=>{
 const c=new IntentClassifier(); assert.equal(c.classify("Phân tích Truyện Kiều").intent,"analyze"); assert.equal(c.classify("So sánh hai tác phẩm").intent,"compare");
});
test("returns matched evidence and no probability claim",()=>{
 const r=new IntentClassifier().classify("Tóm tắt nội dung chính"); assert.equal(r.reason,"rule-match"); assert.ok(r.score>0); assert.equal("confidence" in r,false);
});
test("supports configured intents and supplied entities",()=>{
 const c=new IntentClassifier({intents:[{id:"lookup-author",action:"find",targetType:"author",keywords:["tim"]}]});
 assert.equal(c.classify("Tìm thông tin",{entities:[{type:"author"}]}).intent,"lookup-author");
});
test("special detectors run first and failures are isolated",()=>{
 const r=new IntentClassifier().classify("Câu hỏi",{specialDetectors:[()=>{throw Error("ignored");},()=>"custom-intent"]});
 assert.equal(r.intent,"custom-intent"); assert.equal(r.reason,"special-detector");
});
test("unknown and empty input do not invent a route",()=>{
 const c=new IntentClassifier(); assert.equal(c.classify("").intent,null); assert.equal(c.classify("xyz abc").intent,null);
});