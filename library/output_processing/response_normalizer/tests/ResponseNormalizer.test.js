import test from "node:test";
import assert from "node:assert/strict";
import {ResponseNormalizer,normalizeResponse} from "../index.js";
test("normalizes a standard agent response and preserves extra metadata",()=>{
 const raw={answer:"Kết quả",source:"local",meta:[{id:"x"}],traceId:"t"};
 const result=normalizeResponse(raw);assert.equal(result.answer,"Kết quả");assert.equal(result.traceId,"t");assert.equal(result.valid,true);
});
test("adapts legacy commentary and plain strings",()=>{
 assert.equal(ResponseNormalizer.normalize({commentary:"Nội dung"}).answer,"Nội dung");
 assert.equal(ResponseNormalizer.normalize("Văn bản").answer,"Văn bản");
});
test("returns a safe empty envelope for invalid outputs",()=>{
 const result=ResponseNormalizer.normalize(null);assert.deepEqual(result.meta,[]);assert.equal(result.valid,false);assert.equal(ResponseNormalizer.isValidEnvelope(result),true);
});
test("normalizes malformed optional fields and bounds answer length",()=>{
 const result=ResponseNormalizer.normalize({answer:"123456",meta:"bad",detail:4},{maxAnswerLength:3});
 assert.equal(result.answer,"123");assert.deepEqual(result.meta,[]);assert.equal(result.detail,"4");
});
test("does not claim or perform HTML rendering",()=>{
 const result=ResponseNormalizer.normalize({answer:"<script>alert(1)</script>"});
 assert.equal(result.rendering,"plain-text");assert.equal(result.answer,"<script>alert(1)</script>");
});
test("carries input language and detects output language",()=>{
 const result=normalizeResponse({answer:"Hello, how are you?",inputLanguage:"vi"});
 assert.equal(result.inputLanguage,"vi");
 assert.equal(result.outputLanguage,"en");
 assert.equal(result.outputLanguageDetection.source,"common-word-heuristic");
});
test("explicit output language takes precedence over heuristic detection",()=>{
 const result=normalizeResponse({answer:"Hello!"},{inputLanguage:"fr",outputLanguage:"fr"});
 assert.equal(result.inputLanguage,"fr");
 assert.equal(result.outputLanguage,"fr");
});
