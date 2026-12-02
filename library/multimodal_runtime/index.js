const MODALITIES = Object.freeze(["text","vision","ocr","image_generation","code","formal_math","embedding","reranking","audio_input","audio_output","video","computer_use","spatial"]);
const ID = /^[a-z][a-z0-9_-]*$/;
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const ACTION_MODALITIES = new Set(["computer_use"]);

export class MultimodalCapabilityRuntime {
  constructor({approvalGate=null,audit=null}={}) {
    if (approvalGate!==null && typeof approvalGate!=="function") throw new TypeError("approvalGate must be a function or null");
    if (audit!==null && typeof audit!=="function") throw new TypeError("audit must be a function or null");
    this.approvalGate=approvalGate; this.audit=audit; this.providers=new Map();
  }
  registerProvider(p) {
    if (!isRecord(p)) throw new TypeError("provider must be an object");
    if (typeof p.id!=="string" || !ID.test(p.id)) throw new TypeError("provider.id must be a stable lowercase identifier");
    if (this.providers.has(p.id)) throw new Error("duplicate multimodal provider: "+p.id);
    if (!MODALITIES.includes(p.modality)) throw new TypeError("unsupported modality: "+p.modality);
    if (typeof p.invoke!=="function") throw new TypeError("provider.invoke must be a function");
    if (!Array.isArray(p.operations) || !p.operations.length || p.operations.some(x=>typeof x!=="string" || !ID.test(x))) throw new TypeError("operations must be non-empty operation identifiers");
    const record=Object.freeze({id:p.id,modality:p.modality,operations:Object.freeze([...new Set(p.operations)]),priority:Number.isFinite(p.priority)?p.priority:100,enabled:p.enabled!==false,requiresApproval:ACTION_MODALITIES.has(p.modality),source:p.source||"injected-adapter",invoke:p.invoke});
    this.providers.set(record.id,record); return this.describeProvider(record);
  }
  unregisterProvider(id) { return this.providers.delete(id); }
  describeProvider(p) { return {id:p.id,modality:p.modality,operations:[...p.operations],priority:p.priority,enabled:p.enabled,requiresApproval:p.requiresApproval,source:p.source}; }
  listProviders({modality=null,enabledOnly=false}={}) { return [...this.providers.values()].filter(p=>(!modality||p.modality===modality)&&(!enabledOnly||p.enabled)).sort((a,b)=>a.priority-b.priority||a.id.localeCompare(b.id)).map(p=>this.describeProvider(p)); }
  resolve({modality,operation,providerId=null}={}) {
    if (!MODALITIES.includes(modality)) throw new TypeError("unsupported modality: "+modality);
    if (typeof operation!=="string" || !operation.trim()) throw new TypeError("operation is required");
    return [...this.providers.values()].filter(p=>p.enabled&&p.modality===modality&&p.operations.includes(operation)&&(!providerId||p.id===providerId)).sort((a,b)=>a.priority-b.priority||a.id.localeCompare(b.id))[0]||null;
  }
  async invoke({modality,operation,input,context={},providerId=null}={}) {
    if (!isRecord(context)) throw new TypeError("context must be an object");
    const p=this.resolve({modality,operation,providerId});
    if (!p) return {status:"UNAVAILABLE",modality,operation,reason:"No enabled provider supports this operation"};
    if (p.requiresApproval) {
      if (!this.approvalGate) return {status:"BLOCKED",providerId:p.id,reason:"Computer-use approval gate is not configured"};
      const approved=await this.approvalGate({providerId:p.id,modality,operation,requestedBy:context.requestedBy||null,scope:context.scope||null});
      if (approved!==true) { await this.audit?.({event:"multimodal.action.denied",providerId:p.id,modality,operation}); return {status:"BLOCKED",providerId:p.id,reason:"Explicit approval was not granted"}; }
    }
    await this.audit?.({event:"multimodal.invoke.started",providerId:p.id,modality,operation});
    try { const result=await p.invoke(Object.freeze({modality,operation,input,context:Object.freeze({...context}),providerId:p.id})); await this.audit?.({event:"multimodal.invoke.completed",providerId:p.id,modality,operation}); return {status:"SUCCESS",providerId:p.id,modality,operation,result}; }
    catch(error) { await this.audit?.({event:"multimodal.invoke.failed",providerId:p.id,modality,operation,errorName:error?.name||"Error"}); return {status:"ERROR",providerId:p.id,modality,operation,error:{name:error?.name||"Error",message:String(error?.message||"Provider invocation failed")}}; }
  }
  health() { const ps=[...this.providers.values()]; return {providerCount:ps.length,enabledCount:ps.filter(p=>p.enabled).length,byModality:Object.fromEntries(MODALITIES.map(m=>[m,ps.filter(p=>p.modality===m&&p.enabled).length]))}; }
}
export {MODALITIES as MULTIMODAL_MODALITIES};
export default MultimodalCapabilityRuntime;
