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
 assert.equal(r.valid,false);assert.deepEqual(r.failures.map(x=>x.criterion),["evidence","tone"]);
 assert.equal("score" in r,false);
});
test("validates batches and handles invalid inputs",()=>{
 const v=new EvidenceToneValidator();const batch=v.validateBatch([{content:"Ý kiến riêng"},{content:"Rất hay"}],source);
 assert.equal(batch.totalValid,1);assert.equal(batch.totalInvalid,1);assert.equal(v.validate(null).valid,false);
});
test("extracts bold markdown evidence and returns actionable suggestions",()=>{
 const v=new EvidenceToneValidator();
 const quoted={content:"Nhận xét từ câu **Quạt giấy khép lại** cho thấy hình ảnh mùa thi."};
 assert.equal(v.validateEvidence(quoted,source).valid,true);
 const unsupported=v.validate(quoted,"Một văn bản khác.");
 assert.equal(unsupported.valid,false);
 assert.match(unsupported.failures[0].suggestion,/original text|original source/i);
 const generic=v.validate({content:"Tác phẩm rất hay"},source);
 assert.match(generic.failures[0].suggestion,/concrete observation/i);
});
