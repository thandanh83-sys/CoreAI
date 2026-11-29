const ID=/^[a-z0-9][a-z0-9._:-]{0,127}$/;
function validateResults(results,labels){
 if(!Array.isArray(results)||results.length!==labels.length)throw new TypeError("benchmark runner returned an incomplete result set");
 const seen=new Set();
 return results.map(result=>{
  if(!result||typeof result!=="object"||Array.isArray(result)||
    !ID.test(result.benchmarkId)||!labels.includes(result.benchmarkId)||
    seen.has(result.benchmarkId)||typeof result.passed!=="boolean"||
    typeof result.score!=="number"||!Number.isFinite(result.score)||result.score<0||result.score>1||
    typeof result.reportId!=="string"||!ID.test(result.reportId))
   throw new TypeError("benchmark result does not match the evaluation contract");
  seen.add(result.benchmarkId);
  return {benchmarkId:result.benchmarkId,passed:result.passed,score:result.score,reportId:result.reportId};
 });
}

/**
 * Evidence-gated evaluation coordinator. The host supplies benchmark execution;
 * this class cannot read/modify repository files, generate code or publish.
 */
export class EvolutionEngine{
 constructor({benchmarkRunner,minScore=0.8,maxScoreDrop=0.05}={}){
  if(typeof benchmarkRunner!=="function")throw new TypeError("host-injected benchmarkRunner is required");
  if(typeof minScore!=="number"||!Number.isFinite(minScore)||minScore<0||minScore>1)throw new RangeError("minScore must be between 0 and 1");
  if(typeof maxScoreDrop!=="number"||!Number.isFinite(maxScoreDrop)||maxScoreDrop<0||maxScoreDrop>1)throw new RangeError("maxScoreDrop must be between 0 and 1");
  this.benchmarkRunner=benchmarkRunner;this.minScore=minScore;this.maxScoreDrop=maxScoreDrop;
 }
 async evaluate({proposalId,scopeId,baselineRef,candidateRef,benchmarkIds,signal}={}){
  for(const [key,value] of Object.entries({proposalId,scopeId,baselineRef,candidateRef}))
   if(typeof value!=="string"||!ID.test(value))throw new TypeError(key+" must be a normalized identifier");
  if(baselineRef===candidateRef)throw new Error("baseline and candidate refs must differ");
  if(!Array.isArray(benchmarkIds)||benchmarkIds.length<1||benchmarkIds.length>100||
    !benchmarkIds.every(id=>typeof id==="string"&&ID.test(id))||new Set(benchmarkIds).size!==benchmarkIds.length)
   throw new TypeError("benchmarkIds must be unique normalized identifiers");

  const invoke=async(ref,label)=>{
   if(signal?.aborted)throw new Error("evaluation cancelled");
   const raw=await this.benchmarkRunner({ref,benchmarkIds:[...benchmarkIds],signal});
   return validateResults(raw,benchmarkIds).map(result=>({...result,revision:label}));
  };
  const [baseline,candidate]=await Promise.all([invoke(baselineRef,"baseline"),invoke(candidateRef,"candidate")]);
  const baseById=new Map(baseline.map(x=>[x.benchmarkId,x]));
  const comparisons=candidate.map(result=>{
   const base=baseById.get(result.benchmarkId);
   const delta=Number((result.score-base.score).toFixed(6));
   return {benchmarkId:result.benchmarkId,baselineScore:base.score,candidateScore:result.score,delta,
    baselinePassed:base.passed,candidatePassed:result.passed,baselineReportId:base.reportId,candidateReportId:result.reportId};
  });
  const regressions=comparisons.filter(x=>!x.candidatePassed||x.delta< -this.maxScoreDrop||x.candidateScore<this.minScore);
  return {
   proposalId,scopeId,baselineRef,candidateRef,status:regressions.length?"regression_detected":"review_required",
   promotionEligible:regressions.length===0,requiresHumanReview:true,autoMerge:false,repositoryWrite:false,
   summary:{benchmarkCount:comparisons.length,regressionCount:regressions.length,meanBaselineScore:Number((comparisons.reduce((s,x)=>s+x.baselineScore,0)/comparisons.length).toFixed(6)),
    meanCandidateScore:Number((comparisons.reduce((s,x)=>s+x.candidateScore,0)/comparisons.length).toFixed(6))},
   comparisons,regressions
  };
 }
}
export default EvolutionEngine;
