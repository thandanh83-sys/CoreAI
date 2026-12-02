import {spawn} from "node:child_process";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,isAbsolute} from "node:path";
import {Buffer} from "node:buffer";

const isAbsolutePath=value=>typeof value==="string"&&value.trim()&&(/^(?:[A-Za-z]:[\\/]|\/|\\\\)/).test(value);
const AUDIO_EXTENSIONS=Object.freeze({
 "audio/wav":".wav","audio/x-wav":".wav","audio/mpeg":".mp3",
 "audio/mp3":".mp3","audio/ogg":".ogg","audio/webm":".webm","audio/flac":".flac"
});
const safeEnvironment=()=>{
 const env={};
 for(const key of ["PATH","HOME","TMPDIR","TMP","TEMP","SystemRoot","WINDIR"])if(process.env[key])env[key]=process.env[key];
 return env;
};

export function runLocalProcess({command,args,input="",timeoutMs=60000,signal=null,maxOutputBytes=256*1024,spawnImpl=spawn}={}){
 if(!isAbsolutePath(command))throw new TypeError("local executable must be an absolute path");
 if(!Array.isArray(args)||args.some(value=>typeof value!=="string"))throw new TypeError("process args must be strings");
 if(typeof input!=="string")throw new TypeError("process input must be a string");
 if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>600000)throw new RangeError("timeoutMs is invalid");
 if(!Number.isInteger(maxOutputBytes)||maxOutputBytes<1024)throw new RangeError("maxOutputBytes is invalid");
 if(typeof spawnImpl!=="function")throw new TypeError("spawnImpl must be a function");
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){const error=new Error("process aborted");error.code="PROCESS_ABORTED";reject(error);return;}
  let child;
  try{child=spawnImpl(command,args,{shell:false,windowsHide:true,stdio:["pipe","pipe","pipe"],env:safeEnvironment()});}
  catch(error){reject(error);return;}
  const stdout=[],stderr=[];let stdoutSize=0,stderrSize=0,settled=false;
  const finish=(error,result)=>{
   if(settled)return;settled=true;clearTimeout(timer);signal?.removeEventListener("abort",abort);
   if(error)reject(error);else resolve(result);
  };
  const abort=()=>{child.kill("SIGKILL");const error=new Error("process aborted");error.code="PROCESS_ABORTED";finish(error);};
  const timer=setTimeout(()=>{child.kill("SIGKILL");const error=new Error("process timed out");error.code="PROCESS_TIMEOUT";finish(error);},timeoutMs);
  child.stdout.on("data",chunk=>{stdoutSize+=chunk.length;if(stdoutSize>maxOutputBytes){child.kill("SIGKILL");const error=new Error("process output exceeded limit");error.code="PROCESS_OUTPUT_TOO_LARGE";finish(error);}else stdout.push(chunk);});
  child.stderr.on("data",chunk=>{stderrSize+=chunk.length;if(stderrSize<=maxOutputBytes)stderr.push(chunk);});
  child.once("error",error=>finish(error));
  child.once("close",(code,terminationSignal)=>{
   if(settled)return;
   if(code!==0){const error=new Error("local process exited unsuccessfully");error.code="LOCAL_PROCESS_FAILED";error.exitCode=code;error.signal=terminationSignal;error.stderr=Buffer.concat(stderr).toString("utf8").slice(0,4000);finish(error);return;}
   finish(null,{exitCode:code,stdout:Buffer.concat(stdout).toString("utf8"),stderr:Buffer.concat(stderr).toString("utf8")});
  });
  signal?.addEventListener("abort",abort,{once:true});
  if(signal?.aborted){abort();return;}
  child.stdin.end(input);
 });
}

/**
 * Local Whisper.cpp + Piper adapter factory.
 * Both executables and model files must be installed by the host. No download,
 * shell expansion, arbitrary command, or browser-side credential is involved.
 */
export function createLocalSpeechAdapters({
 whisperExecutable,whisperModel,piperExecutable,piperModel,
 runProcess=runLocalProcess,timeoutMs=120000,maxAudioBytes=20*1024*1024,
 maxTextBytes=100000,maxOutputBytes=10*1024*1024,tempRoot=tmpdir()
}={}){
 for(const [name,value] of [["whisperExecutable",whisperExecutable],["whisperModel",whisperModel],["piperExecutable",piperExecutable],["piperModel",piperModel]]){
  if(!isAbsolutePath(value))throw new TypeError(name+" must be an absolute host path");
 }
 if(typeof runProcess!=="function")throw new TypeError("runProcess must be a function");
 if(typeof tempRoot!=="string"||!isAbsolute(tempRoot))throw new TypeError("tempRoot must be an absolute host path");
 if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>600000)throw new RangeError("timeoutMs is invalid");
 if(!Number.isSafeInteger(maxAudioBytes)||maxAudioBytes<1024||!Number.isSafeInteger(maxTextBytes)||maxTextBytes<1||!Number.isSafeInteger(maxOutputBytes)||maxOutputBytes<44)throw new RangeError("speech size limits are invalid");

 const transcribe=async({content,contentType,signal=null}={})=>{
  const bytes=Buffer.isBuffer(content)?content:content instanceof Uint8Array?Buffer.from(content):null;
  const extension=AUDIO_EXTENSIONS[String(contentType||"").toLowerCase()];
  if(!bytes||!bytes.length||bytes.length>maxAudioBytes||!extension)return {ok:false,status:"rejected",code:"INVALID_LOCAL_AUDIO_INPUT"};
  let directory;
  try{
   directory=await mkdtemp(join(tempRoot,"openmind-whisper-"));
   const inputPath=join(directory,"input"+extension),outputPrefix=join(directory,"transcript");
   await writeFile(inputPath,bytes,{flag:"wx"});
   await runProcess({command:whisperExecutable,args:["-m",whisperModel,"-f",inputPath,"-nt","-np","-otxt","-of",outputPrefix],timeoutMs,signal,maxOutputBytes:64*1024});
   const transcript=await readFile(outputPrefix+".txt","utf8");
   if(!transcript.trim()||Buffer.byteLength(transcript,"utf8")>maxTextBytes)return {ok:false,status:"failed",code:"WHISPER_INVALID_TRANSCRIPT"};
   return {ok:true,status:"completed",text:transcript.trim(),provider:"whisper.cpp"};
  }catch(error){return {ok:false,status:error?.code==="PROCESS_ABORTED"?"cancelled":"failed",code:error?.code==="PROCESS_TIMEOUT"?"WHISPER_TIMEOUT":"WHISPER_TRANSCRIPTION_FAILED"};}
  finally{if(directory)await rm(directory,{recursive:true,force:true}).catch(()=>{});}
 };
 const synthesize=async({text,signal=null}={})=>{
  if(typeof text!=="string"||!text.trim()||Buffer.byteLength(text,"utf8")>maxTextBytes)return {ok:false,status:"rejected",code:"INVALID_LOCAL_SPEECH_TEXT"};
  let directory;
  try{
   directory=await mkdtemp(join(tempRoot,"openmind-piper-"));
   const outputPath=join(directory,"speech.wav");
   await runProcess({command:piperExecutable,args:["--model",piperModel,"--output_file",outputPath],input:text,timeoutMs,signal,maxOutputBytes:64*1024});
   const bytes=await readFile(outputPath);
   if(bytes.length<44||bytes.length>maxOutputBytes||bytes.toString("ascii",0,4)!=="RIFF"||bytes.toString("ascii",8,12)!=="WAVE")return {ok:false,status:"failed",code:"PIPER_INVALID_AUDIO_OUTPUT"};
   return {ok:true,status:"completed",content:bytes,contentType:"audio/wav",provider:"piper"};
  }catch(error){return {ok:false,status:error?.code==="PROCESS_ABORTED"?"cancelled":"failed",code:error?.code==="PROCESS_TIMEOUT"?"PIPER_TIMEOUT":"PIPER_SYNTHESIS_FAILED"};}
  finally{if(directory)await rm(directory,{recursive:true,force:true}).catch(()=>{});}
 };
 return Object.freeze({transcribe,synthesize,providers:Object.freeze(["whisper.cpp","piper"])});
}


/** Register the local engines with the existing host-owned media router. */
export function registerLocalSpeechAdapters(mediaRouter,speech,{priority=100}={}){
 if(!mediaRouter||typeof mediaRouter.register!=="function")throw new TypeError("MediaCapabilityRouter-compatible instance is required");
 if(!speech||typeof speech.transcribe!=="function"||typeof speech.synthesize!=="function")throw new TypeError("local speech adapters are required");
 if(!Number.isSafeInteger(priority))throw new TypeError("priority must be a safe integer");
 const transcriptionId=mediaRouter.register({
  id:"whisper-cpp-local",mediaTypes:["audio"],operation:"transcribe-audio",priority,enabled:true,
  handler:async input=>{
   const result=await speech.transcribe(input);
   if(!result?.ok||typeof result.text!=="string")throw new Error(result?.code||"WHISPER_TRANSCRIPTION_FAILED");
   return {text:result.text};
  }
 });
 const synthesisId=mediaRouter.register({
  id:"piper-local",mediaTypes:["audio"],operation:"synthesize-audio",priority,enabled:true,
  handler:async input=>{
   const result=await speech.synthesize(input);
   if(!result?.ok||!result.content||typeof result.contentType!=="string")throw new Error(result?.code||"PIPER_SYNTHESIS_FAILED");
   return {content:result.content,contentType:result.contentType};
  }
 });
 return Object.freeze({transcriptionId,synthesisId});
}
