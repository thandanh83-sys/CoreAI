import test from "node:test";
import assert from "node:assert/strict";
import {MultimodalAdapterRegistry,createTransformersModalityHandler,createTransformersSpeechSynthesis,createTransformersSpeechRecognition} from "../index.js";

const principal={id:"user-1",scopeId:"tenant-1"};
const asset=(assetId,scopeId,mediaType,bytes=Buffer.from("fixture"))=>({assetId,scopeId,mediaType,mimeType:mediaType==="audio"?"audio/wav":"application/octet-stream",bytes});
function setup(overrides={}){return new MultimodalAdapterRegistry({
 assetResolver:async({assetId,scopeId})=>asset(assetId,scopeId,assetId.startsWith("audio")?"audio":"image"),
 authorize:async()=>true,
 handlers:{image:async({bytes})=>({label:"image",size:bytes.length}),audio:async({bytes})=>({transcript:"spoken words",size:bytes.length})},
 ...overrides
});}
test("dispatches image and audio assets only through authorized modality handlers",async()=>{
 const registry=setup();
 const result=await registry.processParts({requestId:"r1",scopeId:"tenant-1",principal,parts:[
  {type:"asset_ref",assetId:"image-1",mediaType:"image"},
  {type:"asset_ref",assetId:"audio-1",mediaType:"audio"}
 ]});
 assert.equal(result.ok,true);assert.equal(result.results.length,2);
});
test("fails closed when a modality adapter is absent or authorization is denied",async()=>{
 const missing=setup({handlers:{image:async()=>({ok:true})}});
 const unsupported=await missing.processParts({requestId:"r",scopeId:"tenant-1",principal,parts:[{type:"asset_ref",assetId:"video-1",mediaType:"video"}]});
 assert.equal(unsupported.code,"MODALITY_ADAPTER_UNAVAILABLE");
 const denied=setup({authorize:async()=>false});
 assert.equal((await denied.processParts({requestId:"r",scopeId:"tenant-1",principal,parts:[{type:"asset_ref",assetId:"image-1",mediaType:"image"}]})).code,"MODALITY_NOT_AUTHORIZED");
});
test("rejects cross-scope assets, media-type mismatches and digest mismatches",async()=>{
 const crossScope=setup({assetResolver:async({assetId})=>asset(assetId,"other-tenant","image")});
 const scopeResult=await crossScope.processParts({requestId:"r",scopeId:"tenant-1",principal,parts:[{type:"asset_ref",assetId:"image-1",mediaType:"image"}]});
 assert.equal(scopeResult.code,"INVALID_OR_OVERSIZED_ASSET");
 const registry=setup({assetResolver:async({assetId,scopeId})=>asset(assetId,scopeId,"audio")});
 const result=await registry.processParts({requestId:"r",scopeId:"tenant-1",principal,parts:[{type:"asset_ref",assetId:"image-1",mediaType:"image"}]});
 assert.equal(result.code,"INVALID_OR_OVERSIZED_ASSET");
 const digest=setup({assetResolver:async({assetId,scopeId})=>asset(assetId,scopeId,"image")});
 assert.equal((await digest.processParts({requestId:"r",scopeId:"tenant-1",principal,parts:[{type:"asset_ref",assetId:"image-1",mediaType:"image",sha256:"b".repeat(64)}]})).code,"ASSET_DIGEST_MISMATCH");
});
test("synthesizes speech only with authorization and a scoped asset writer",async()=>{
 const registry=setup({speechSynthesis:async()=>({bytes:Buffer.from("audio"),mimeType:"audio/wav"}),assetWriter:async({scopeId})=>({assetId:"stored-audio",scopeId})});
 const result=await registry.synthesizeSpeech({requestId:"r",scopeId:"tenant-1",principal,text:"Hello"});
 assert.equal(result.ok,true);assert.equal(result.asset.assetId,"stored-audio");assert.equal(result.mimeType,"audio/wav");assert.equal("mimeType" in result.asset,false);
});
test("wraps host-provided Transformers.js tasks without downloading models",async()=>{
 const handler=createTransformersModalityHandler({run:async input=>({transcript:input.length})},{inputMapper:ctx=>ctx.bytes,outputMapper:x=>x});
 assert.deepEqual(await handler({bytes:Buffer.from("audio")}),{transcript:5});
});


test("converts Transformers.js text-to-audio output into a WAV asset payload",async()=>{
 const adapter={task:"text-to-audio",run:async text=>({audio:Float32Array.from([0,0.5,-0.5]),sampling_rate:16000})};
 const synthesize=createTransformersSpeechSynthesis(adapter);
 const result=await synthesize({text:"Hello"});
 assert.equal(result.mimeType,"audio/wav");
 assert.equal(result.bytes.toString("ascii",0,4),"RIFF");
 assert.equal(result.bytes.readUInt32LE(24),16000);
 assert.equal(result.bytes.length,50);
});


test("normalizes Transformers.js automatic speech recognition output",async()=>{
 const adapter={task:"automatic-speech-recognition",run:async bytes=>({text:"recognized "+bytes.length})};
 const recognize=createTransformersSpeechRecognition(adapter);
 assert.deepEqual(await recognize({bytes:Buffer.from("voice")}),{transcript:"recognized 5"});
});
