import test from "node:test";
import assert from "node:assert/strict";
import {EvidenceToneValidator} from "../index.js";
const source="Quạt giấy khép lại mùa thi, áo dài bay giữa kinh kỳ.";
test("accepts a literal quote regardless of case and whitespace",()=>{
 const v=new EvidenceToneValidator();assert.equal(v.validateEvidence({quote:"Quạt giấy khép lại"},source).valid,true);
 assert.equal(v.validateEvidence({quote:"QUẠT  giấy   khép lại"},source).valid,true);
});
test("rejects unsupported quoted evidence",()=>{
 const r=new EvidenceToneValidator().validateEvidence({quote:"Trăng vàng soi bóng"},source);assert.equal(r.valid,false);
});
test("checks configurable tone and generic praise rules",()=>{
 const v=new EvidenceToneValidator();assert.equal(v.validateTone({content:"Bài thơ này thật dở"}).valid,false);
 assert.equal(v.validateSpecificity({content:"Tác phẩm rất hay"}).valid,false);
 assert.equal(v.validateSpecificity({quote:"câu thơ",content:"Câu thơ này rất hay"}).valid,true);
});
test("returns combined failures without scoring",()=>{
 const r=new EvidenceToneValidator().validate({quote:"không có",content:"Bài thơ rất tệ và rất hay"},source);
 assert.equal(r.valid,false);assert.deepEqual(r.failures.map(x=>x.criterion),["evidence","tone","specificity"]);
 assert.equal("score" in r,false);
});
test("validates batches and handles invalid inputs",()=>{
 const v=new EvidenceToneValidator();const batch=v.validateBatch([{content:"Ý kiến riêng"},{content:"Rất hay"}],source);
 assert.equal(batch.totalValid,1);assert.equal(batch.totalInvalid,1);assert.equal(v.validate(null).valid,false);
});