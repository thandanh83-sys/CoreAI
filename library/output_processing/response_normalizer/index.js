import { detectLanguage } from "../../input_processing/text_preprocessor/index.js";

function asText(value){return typeof value==="string"?value:(value===null||value===undefined?"":String(value));}
function languageValue(value,fallback) {
  if (typeof value === "string" && /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/u.test(value) && value.length <= 35) return value;
  return fallback;
}
export const ResponseNormalizer={
 normalize(raw,{fallbackSource="unknown",maxAnswerLength=100000,inputLanguage=null,outputLanguage=null}={}) {
  if(typeof raw==="string") raw={answer:raw};
  if(!raw||typeof raw!=="object"||Array.isArray(raw)) return {answer:"",detail:"",source:"error",meta:[],valid:false,error:"invalid-result",inputLanguage:"und",outputLanguage:"und"};
  const answer=asText(raw.answer??raw.commentary??raw.text??raw.message).slice(0,maxAnswerLength);
  const detail=asText(raw.detail);
  const source=asText(raw.source||fallbackSource)||fallbackSource;
  const meta=Array.isArray(raw.meta)?raw.meta:[];
  const resolvedInputLanguage=languageValue(raw.inputLanguage??raw.input_language??inputLanguage,"und");
  const explicitOutput=raw.outputLanguage??raw.output_language??outputLanguage;
  const detectedOutput=detectLanguage(answer);
  const resolvedOutputLanguage=languageValue(explicitOutput,detectedOutput.language);
  return {...raw,answer,detail,source,meta,valid:answer.trim().length>0,rendering:"plain-text",
    inputLanguage:resolvedInputLanguage,outputLanguage:resolvedOutputLanguage,
    outputLanguageDetection:detectedOutput};
 },
 isValidEnvelope(value) {
  return !!value&&typeof value==="object"&&!Array.isArray(value)&&typeof value.answer==="string"&&
   typeof value.detail==="string"&&typeof value.source==="string"&&Array.isArray(value.meta);
 }
};
export function normalizeResponse(raw,options){return ResponseNormalizer.normalize(raw,options);}
export default ResponseNormalizer;
