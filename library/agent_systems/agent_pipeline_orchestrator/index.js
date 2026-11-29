import {ResponseNormalizer} from "../../output_processing/response_normalizer/index.js";
import {normalizeVietnameseText} from "../../input_processing/text_preprocessor/index.js";
export class AgentPipelineOrchestrator {
 constructor({registry,normalizer=ResponseNormalizer}={}) {
  if(!registry||typeof registry.dispatch!=="function"||typeof registry.detectIntent!=="function")throw new TypeError("registry must implement detectIntent() and dispatch()");
  this.registry=registry;this.normalizer=normalizer;
 }
 async dispatch(text,payload={}, {intent=null,agentKey=null}={}) {
  const original=String(text||"");
  const detected=intent?{intent,agentKey}:(this.registry.detectIntent(original)||this.registry.detectIntent(normalizeVietnameseText(original)));
  if(!detected?.intent)return {ok:false,route:null,result:this.normalizer.normalize(null)};
  try {
   const raw=await this.registry.dispatch(detected.intent,{...payload,text:original},{agentKey:agentKey||detected.agentKey});
   return {ok:true,route:detected,result:this.normalizer.normalize(raw,{fallbackSource:detected.agentKey||"agent"})};
  } catch(error) {
   return {ok:false,route:detected,error:error instanceof Error?error.message:String(error),result:this.normalizer.normalize({answer:"",source:"error",meta:[]})};
  }
 }
 async runPipeline(stages,initialPayload={}, {mode="sequential",stopOnError=false}={}) {
  if(!Array.isArray(stages))throw new TypeError("stages must be an array");
  if(!["sequential","parallel"].includes(mode))throw new TypeError("mode must be sequential or parallel");
  const context={...initialPayload},results=[];
  const runStage=async(stage,payload)=>{
   if(!stage||typeof stage!=="object"||typeof stage.intent!=="string"||!stage.intent)return {id:stage?.id??null,status:"rejected",error:"stage requires an intent"};
   try {
    const raw=await this.registry.dispatch(stage.intent,{...payload,...(stage.payload||{})},{agentKey:stage.agentKey});
    const result=this.normalizer.normalize(raw,{fallbackSource:stage.agentKey||"agent"});
    if(stage.outputKey&&mode==="sequential")context[stage.outputKey]=result;
    return {id:stage.id??stage.intent,intent:stage.intent,agentKey:stage.agentKey||null,status:"fulfilled",result};
   } catch(error){return {id:stage.id??stage.intent,intent:stage.intent,agentKey:stage.agentKey||null,status:"rejected",error:error instanceof Error?error.message:String(error)};}
  };
  if(mode==="parallel")results.push(...await Promise.all(stages.map(stage=>runStage(stage,{...context}))));
  else {
   for(const stage of stages){const outcome=await runStage(stage,context);results.push(outcome);if(stopOnError&&outcome.status==="rejected")break;}
   while(results.length<stages.length)results.push({id:stages[results.length]?.id??null,status:"skipped",reason:"stopped-after-error"});
  }
  return {ok:results.every(item=>item.status==="fulfilled"),mode,results,context};
 }
}
export default AgentPipelineOrchestrator;