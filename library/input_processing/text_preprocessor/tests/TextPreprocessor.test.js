import test from "node:test";
import assert from "node:assert/strict";
import {TextPreprocessor,normalizeVietnameseText,detectLanguage} from "../index.js";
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
test("detects explicit BCP-47 input language without guessing",()=>{
 const result=new TextPreprocessor().preprocess("Bonjour tout le monde",{languageHint:"fr"});
 assert.equal(result.language,"fr"); assert.equal(result.languageSource,"explicit-hint");
});
test("preserves accents and Unicode text outside Vietnamese-specific preprocessing",()=>{
 const p=new TextPreprocessor();
 const french=p.preprocess("Éléphant et forêt");
 const japanese=p.preprocess("日本語の文章");
 assert.equal(french.normalized,"éléphant et forêt");
 assert.equal(french.language,"und");
 assert.equal(japanese.language,"ja");
 assert.equal(japanese.normalized,"日本語の文章");
});
test("detects common Latin-script languages conservatively",()=>{
 assert.equal(detectLanguage("The weather is nice today").language,"en");
 assert.equal(detectLanguage("Hola, ¿cómo estás?").language,"es");
 assert.equal(detectLanguage("ภาษาไทย").language,"th");
});

test("does not confuse common Spanish or French accents with Vietnamese",()=>{
 assert.equal(detectLanguage("Hola, ¿cómo estás?").language,"es");
 assert.equal(detectLanguage("Éléphant et forêt").language,"und");
});
test("returns an uncertain language for Han-only text without context",()=>{
 const result=detectLanguage("你好世界");
 assert.equal(result.language,"und");
 assert.equal(result.script,"Hani");
});
