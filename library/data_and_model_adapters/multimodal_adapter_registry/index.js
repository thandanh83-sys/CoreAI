import {Buffer} from "node:buffer";
import {createHash} from "node:crypto";

const MEDIA_TYPES=new Set(["image","audio","video","pdf","document"]);
const CAPABILITY_BY_MEDIA=Object.freeze({
  image:"process-image",audio:"process-audio",video:"process-video",pdf:"extract-pdf",document:"extract-document"
});
const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const byteLength=value=>Buffer.isBuffer(value)?value.length:value instanceof Uint8Array?value.byteLength:-1;

/**
 * Scoped multimodal dispatcher. Asset bytes are resolved by a trusted host
 * asset store; clients can only submit opaque asset IDs, never arbitrary URLs
 * or filesystem paths. Every modality requires an explicit handler and grant.
 */
export class MultimodalAdapterRegistry{
  constructor({assetResolver,authorize,handlers={},speechSynthesis=null,assetWriter=null,maxAssetBytes=20*1024*1024,maxOutputBytes=20*1024*1024}={}){
    if(typeof assetResolver!=="function")throw new TypeError("host assetResolver is required");
    if(typeof authorize!=="function")throw new TypeError("host authorization callback is required");
    if(!isRecord(handlers))throw new TypeError("handlers must be a media-type map");
    for(const [mediaType,handler] of Object.entries(handlers)){
      if(!MEDIA_TYPES.has(mediaType)||typeof handler!=="function")throw new TypeError("invalid multimodal handler: "+mediaType);
    }
    if(speechSynthesis!==null&&typeof speechSynthesis!=="function")throw new TypeError("speechSynthesis must be a function");
    if(assetWriter!==null&&typeof assetWriter!=="function")throw new TypeError("assetWriter must be a function");
    if(!Number.isInteger(maxAssetBytes)||maxAssetBytes<1||!Number.isInteger(maxOutputBytes)||maxOutputBytes<1)throw new RangeError("asset limits must be positive integers");
    this.assetResolver=assetResolver;this.authorize=authorize;this.handlers=new Map(Object.entries(handlers));
    this.speechSynthesis=speechSynthesis;this.assetWriter=assetWriter;this.maxAssetBytes=maxAssetBytes;this.maxOutputBytes=maxOutputBytes;
  }

  supportedMediaTypes(){return [...this.handlers.keys()].sort();}
  async processParts({requestId,scopeId,principal,parts,signal=null}={}){
    if(typeof requestId!=="string"||!requestId||typeof scopeId!=="string"||!scopeId||!isRecord(principal)||(principal.scopeId||principal.tenantId||principal.id)!==scopeId||!Array.isArray(parts)){
      return {ok:false,status:"rejected",code:"INVALID_MULTIMODAL_REQUEST"};
    }
    const results=[];
    for(let index=0;index<parts.length;index+=1){
      const part=parts[index];
      if(signal?.aborted)return {ok:false,status:"cancelled",code:"REQUEST_CANCELLED",results};
      if(!isRecord(part))return {ok:false,status:"rejected",code:"INVALID_INPUT_PART",index};
      if(part.type==="text"){results.push({index,type:"text",text:part.text});continue;}
      if(part.type!=="asset_ref"||typeof part.assetId!=="string"||!MEDIA_TYPES.has(part.mediaType)){
        return {ok:false,status:"rejected",code:"INVALID_ASSET_REFERENCE",index};
      }
      const mediaType=part.mediaType,capability=CAPABILITY_BY_MEDIA[mediaType],handler=this.handlers.get(mediaType);
      if(!handler)return {ok:false,status:"unsupported",code:"MODALITY_ADAPTER_UNAVAILABLE",mediaType,index};
      let allowed=false;
      try{allowed=await this.authorize({principal,scopeId,requestId,assetId:part.assetId,mediaType,capability})===true;}catch{allowed=false;}
      if(!allowed)return {ok:false,status:"denied",code:"MODALITY_NOT_AUTHORIZED",mediaType,index};
      let asset;
      try{asset=await this.assetResolver({assetId:part.assetId,scopeId,principal,requestId,signal});}catch{return {ok:false,status:"failed",code:"ASSET_RESOLUTION_FAILED",index};}
      const bytes=asset?.bytes;
      if(!isRecord(asset)||asset.assetId!==part.assetId||asset.scopeId!==scopeId||asset.mediaType!==mediaType||byteLength(bytes)<0||byteLength(bytes)>this.maxAssetBytes){
        return {ok:false,status:"rejected",code:"INVALID_OR_OVERSIZED_ASSET",index};
      }
      if(part.sha256){
        const actualDigest=createHash("sha256").update(bytes).digest("hex");
        if(part.sha256.toLowerCase()!==actualDigest)return {ok:false,status:"rejected",code:"ASSET_DIGEST_MISMATCH",index};
      }
      try{
        const output=await handler({operation:"analyze",mediaType,bytes,mimeType:asset.mimeType||"application/octet-stream",fileName:asset.fileName||null,requestId,scopeId,principal,signal});
        const encoded=JSON.stringify(output);
        if(encoded===undefined||Buffer.byteLength(encoded)>this.maxOutputBytes)return {ok:false,status:"failed",code:"MULTIMODAL_OUTPUT_INVALID_OR_TOO_LARGE",index};
        results.push({index,type:"asset_result",mediaType,output});
      }catch{return {ok:false,status:"failed",code:"MODALITY_PROCESSING_FAILED",mediaType,index};}
    }
    return {ok:true,status:"completed",requestId,results};
  }

  async synthesizeSpeech({requestId,scopeId,principal,text,voice=null,signal=null}={}){
    if(typeof text!=="string"||!text.trim()||!isRecord(principal)||(principal.scopeId||principal.tenantId||principal.id)!==scopeId){
      return {ok:false,status:"rejected",code:"INVALID_SPEECH_REQUEST"};
    }
    if(!this.speechSynthesis||!this.assetWriter)return {ok:false,status:"unsupported",code:"SPEECH_SYNTHESIS_UNAVAILABLE"};
    let allowed=false;
    try{allowed=await this.authorize({principal,scopeId,requestId,mediaType:"audio",capability:"synthesize-audio"})===true;}catch{allowed=false;}
    if(!allowed)return {ok:false,status:"denied",code:"SPEECH_SYNTHESIS_NOT_AUTHORIZED"};
    try{
      const audio=await this.speechSynthesis({text,voice,signal});
      const bytes=audio?.bytes;
      if(byteLength(bytes)<0||byteLength(bytes)>this.maxOutputBytes||typeof audio.mimeType!=="string")return {ok:false,status:"failed",code:"INVALID_SYNTHESIZED_AUDIO"};
      const stored=await this.assetWriter({bytes,mimeType:audio.mimeType,scopeId,principal,requestId,mediaType:"audio"});
      if(!isRecord(stored)||typeof stored.assetId!=="string"||stored.scopeId!==scopeId)return {ok:false,status:"failed",code:"AUDIO_ASSET_STORE_FAILED"};
      return {ok:true,status:"completed",asset:{type:"asset_ref",assetId:stored.assetId,mediaType:"audio",mimeType:audio.mimeType}};
    }catch{return {ok:false,status:"failed",code:"SPEECH_SYNTHESIS_FAILED"};}
  }
}

/** Wrap a host-created Transformers.js pipeline as an explicit modality handler. */
export function createTransformersModalityHandler(adapter,{inputMapper=value=>value,outputMapper=value=>value}={}){
  if(!adapter||typeof adapter.run!=="function"||typeof inputMapper!=="function"||typeof outputMapper!=="function")throw new TypeError("adapter and mapper functions are required");
  return async context=>{
    if(context.signal?.aborted)throw Object.assign(new Error("aborted"),{name:"AbortError"});
    const input=inputMapper(context);
    const output=await adapter.run(input,context.signal?{signal:context.signal}:{});
    if(context.signal?.aborted)throw Object.assign(new Error("aborted"),{name:"AbortError"});
    return outputMapper(output);
  };
}

export default MultimodalAdapterRegistry;
