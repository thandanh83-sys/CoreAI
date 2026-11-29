import test from "node:test";
import assert from "node:assert/strict";
import {TextPreprocessor,normalizeVietnameseText} from "../index.js";
test("normalizes Vietnamese diacritics and punctuation",()=>assert.equal(normalizeVietnameseText("Truyện Kiều, NGUYỄN Du!"),"truyen kieu nguyen du"));
test("expands common abbreviations",()=>assert.equal(new TextPreprocessor().preprocess("ko biet ntn").normalized,"khong biet nhu the nao"));
test("corrects configured vocabulary only when threshold is met",()=>{
 const p=new TextPreprocessor({vocabulary:["truyen","kieu"],fuzzyThreshold:0.7});
 const r=p.preprocess("truyenn kieu"); assert.equal(r.tokens[0],"truyen"); assert.equal(r.corrections[0].from,"truyenn");
});
test("filters stopwords only when requested",()=>assert.deepEqual(new TextPreprocessor().preprocess("ai la nguyen du",{removeStopwords:true}).tokens,["nguyen","du"]));
test("bounds input and handles invalid values",()=>{
 const p=new TextPreprocessor({maxInputLength:5}); assert.equal(p.preprocess("abcdef").truncated,true); assert.deepEqual(p.preprocess(null).tokens,[]);
});