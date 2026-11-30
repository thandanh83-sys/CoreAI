import test from "node:test";
import assert from "node:assert/strict";
import {ContemplativeQuestionEngine as engine} from "../index.js";
test("creates structural questions tied to a supplied line",()=>{
 const result=engine.generate({analysis:{coreLine:"Bầu ơi thương lấy bí cùng",prosody:{total:6,pattern:"bang-dominant"},context:{previous:"Câu trước"}}});
 assert.ok(result.length);assert.equal(result[0].quote,"Bầu ơi thương lấy bí cùng");
});
test("limits output to five questions and accepts caller prompts",()=>{
 const prompts={a:{questions:["A?","B?"]},b:{questions:["C?","D?"]},c:{questions:["E?"]},d:{questions:["F?"]},e:{questions:["G?"]}};
 const result=engine.generate({prompts,maxQuestions:5,random:()=>0});assert.equal(result.length,5);
});
test("does not generate structural claims without analysis signals",()=>assert.deepEqual(engine.generate({analysis:{},prompts:{}}),[]));
test("exposes dimension and corpus statistics",()=>{
 const prompts={_meta:{questions:["ignored"]},image:{name:"Hình tượng",questions:["Q1","Q2"]}};
 assert.deepEqual(engine.listDimensions(prompts),[{key:"image",name:"Hình tượng"}]);assert.equal(engine.countQuestions(prompts),2);
});
test("supports deterministic random selection and invalid dimensions",()=>{
 const prompts={x:{questions:["first","second"]}};
 assert.equal(engine.getQuestionForDimension(prompts,"x",{random:()=>0}),"first");assert.equal(engine.getQuestionForDimension(prompts,"missing"),null);
});