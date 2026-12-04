import test from "node:test";
import assert from "node:assert/strict";
import {VietnamesePoetrySurfaceAnalyzer as analyzer} from "../index.js";
test("returns a structured empty result for invalid input",()=>{
 assert.equal(analyzer.analyze("").valid,false);assert.equal(analyzer.analyze(null).reason,"empty-text");
});
test("selects a representative line and extracts adjacent context",()=>{
 const result=analyzer.analyze("Câu ngắn\nBầu ơi thương lấy bí cùng\nTuy rằng khác giống nhưng chung một giàn");
 assert.equal(result.valid,true);assert.equal(result.coreLine,"Tuy rằng khác giống nhưng chung một giàn");
 assert.equal(result.context.previous,"Bầu ơi thương lấy bí cùng");
});
test("counts orthographic Bằng and Trắc tone marks",()=>{
 const result=analyzer.analyze("Bầu ơi thương lấy bí cùng");
 assert.equal(result.prosody.total,6);assert.equal(result.prosody.bang,4);assert.equal(result.prosody.trac,2);
});
test("compares final written syllables but explicitly does not claim rhyme",()=>{
 const result=analyzer.analyze("Một câu thơ dài có chữ hoa cuối là hoa\nCó dòng khác kết thúc bằng chữ hòa");
 assert.equal(result.lineEndings.sameFinalWrittenSyllable,true);
 assert.match(result.limitations[2],/not a rhyme detector/);
});
test("returns explicit limitations for all outputs",()=>{
 assert.ok(analyzer.analyze("Một dòng thơ đủ dài để xem xét").limitations.length>=4);
});