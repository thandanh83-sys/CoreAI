function asText(value){return typeof value==="string"?value:(value===null||value===undefined?"":String(value));}
export const ResponseNormalizer={
 normalize(raw,{fallbackSource="unknown",maxAnswerLength=100000}={}) {
  if(typeof raw==="string") raw={answer:raw};
  if(!raw||typeof raw!=="object"||Array.isArray(raw)) return {answer:"",detail:"",source:"error",meta:[],valid:false,error:"invalid-result"};
  const answer=asText(raw.answer??raw.commentary??raw.text).slice(0,maxAnswerLength);
  const detail=asText(raw.detail);
  const source=asText(raw.source||fallbackSource)||fallbackSource;
  const meta=Array.isArray(raw.meta)?raw.meta:[];
  return {...raw,answer,detail,source,meta,valid:answer.trim().length>0,rendering:"plain-text"};
 },
 isValidEnvelope(value) {
  return !!value&&typeof value==="object"&&!Array.isArray(value)&&typeof value.answer==="string"&&
   typeof value.detail==="string"&&typeof value.source==="string"&&Array.isArray(value.meta);
 }
};
export function normalizeResponse(raw,options){return ResponseNormalizer.normalize(raw,options);}
export default ResponseNormalizer;