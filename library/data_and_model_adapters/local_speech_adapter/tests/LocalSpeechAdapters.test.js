import test from "node:test";
import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
import {createLocalSpeechAdapters,registerLocalSpeechAdapters} from "../index.js";
import {MediaCapabilityRouter} from "../../media_capability_router/index.js";

const base={
 whisperExecutable:"/opt/openmind/bin/whisper-cli",
 whisperModel:"/opt/openmind/models/ggml-base.bin",
 piperExecutable:"/opt/openmind/bin/piper",
 piperModel:"/opt/openmind/models/vi_VN-model.onnx"
};
const fakeRunner=async({command,args,input})=>{
 if(command.endsWith("whisper-cli")){
  const prefix=args[args.indexOf("-of")+1];
  await writeFile(prefix+".txt","  Xin chào OpenMind.  ","utf8");
 }else{
  const path=args[args.indexOf("--output_file")+1];
  const wav=Buffer.alloc(44);wav.write("RIFF",0);wav.write("WAVE",8);
  await writeFile(path,wav);
  assert.equal(input,"Xin chào OpenMind");
 }
 return {exitCode:0,stdout:"",stderr:""};
};

test("local STT uses Whisper.cpp and returns normalized transcript",async()=>{
 const speech=createLocalSpeechAdapters({...base,runProcess:fakeRunner});
 const result=await speech.transcribe({content:Buffer.from("audio"),contentType:"audio/wav"});
 assert.equal(result.ok,true);
 assert.equal(result.text,"Xin chào OpenMind.");
 assert.equal(result.provider,"whisper.cpp");
});

test("local TTS uses Piper and validates WAV output",async()=>{
 const speech=createLocalSpeechAdapters({...base,runProcess:fakeRunner});
 const result=await speech.synthesize({text:"Xin chào OpenMind"});
 assert.equal(result.ok,true);
 assert.equal(result.contentType,"audio/wav");
 assert.equal(result.content.toString("ascii",0,4),"RIFF");
});

test("rejects non-absolute executable paths and unsupported audio formats",async()=>{
 assert.throws(()=>createLocalSpeechAdapters({...base,whisperExecutable:"whisper-cli"}),TypeError);
 const speech=createLocalSpeechAdapters({...base,runProcess:fakeRunner});
 assert.equal((await speech.transcribe({content:Buffer.from("audio"),contentType:"application/octet-stream"})).code,"INVALID_LOCAL_AUDIO_INPUT");
});

test("process timeout is surfaced without exposing host errors",async()=>{
 const speech=createLocalSpeechAdapters({...base,runProcess:async()=>{const error=new Error("timeout");error.code="PROCESS_TIMEOUT";throw error;}});
 assert.equal((await speech.transcribe({content:Buffer.from("audio"),contentType:"audio/wav"})).code,"WHISPER_TIMEOUT");
});

test("local speech adapters register with the existing media capability router",async()=>{
 const speech=createLocalSpeechAdapters({...base,runProcess:fakeRunner});
 const router=new MediaCapabilityRouter({
  resolveAsset:async({assetId,mediaType})=>({assetId,mediaType,content:Buffer.from("audio"),contentType:"audio/wav"})
 });
 const ids=registerLocalSpeechAdapters(router,speech);
 assert.equal(ids.transcriptionId,"whisper-cpp-local");
 assert.equal(ids.synthesisId,"piper-local");
 const result=await router.processAssetPart({
  part:{type:"asset_ref",assetId:"asset-1",mediaType:"audio"},
  principal:{type:"user",id:"user-1",tenantId:"tenant-1"},
  requestId:"request-12345678"
 });
 assert.equal(result.ok,true);
 assert.match(result.text,/Xin chào OpenMind/);
});
