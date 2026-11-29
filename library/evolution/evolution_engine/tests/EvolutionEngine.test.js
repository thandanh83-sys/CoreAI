import test from "node:test";
import assert from "node:assert/strict";
import {EvolutionEngine} from "../index.js";
const ids=["routing","retrieval"];
function runnerFor(scoreMap,passMap={}){
 return async({ref,benchmarkIds})=>benchmarkIds.map(id=>({benchmarkId:id,passed:passMap[id]??true,score:scoreMap[ref][id],reportId:ref+"-"+id}));
}
test("marks a non-regressing candidate eligible for review, never auto-merge",async()=>{
 const engine=new EvolutionEngine({benchmarkRunner:runnerFor({base:{routing:0.85,retrieval:0.86},candidate:{routing:0.9,retrieval:0.87}})});
 const result=await engine.evaluate({proposalId:"proposal-1",scopeId:"workspace-a",baselineRef:"base",candidateRef:"candidate",benchmarkIds:ids});
 assert.equal(result.status,"review_required");assert.equal(result.promotionEligible,true);
 assert.equal(result.requiresHumanReview,true);assert.equal(result.autoMerge,false);assert.equal(result.repositoryWrite,false);
});
test("detects score and pass/fail regressions",async()=>{
 const engine=new EvolutionEngine({benchmarkRunner:runnerFor({base:{routing:0.9,retrieval:0.9},candidate:{routing:0.95,retrieval:0.7}},{retrieval:false}),maxScoreDrop:0.05});
 const result=await engine.evaluate({proposalId:"proposal-1",scopeId:"workspace-a",baselineRef:"base",candidateRef:"candidate",benchmarkIds:ids});
 assert.equal(result.status,"regression_detected");assert.equal(result.promotionEligible,false);assert.equal(result.regressions.length,1);
});
test("requires complete unique benchmark results",async()=>{
 const engine=new EvolutionEngine({benchmarkRunner:async()=>[{benchmarkId:"routing",passed:true,score:0.9,reportId:"report-1"}]});
 await assert.rejects(engine.evaluate({proposalId:"proposal-1",scopeId:"workspace-a",baselineRef:"base",candidateRef:"candidate",benchmarkIds:ids}),/incomplete/);
});
test("does not invoke the runner when the request is aborted",async()=>{
 let calls=0;const engine=new EvolutionEngine({benchmarkRunner:async()=>{calls++;return [];}});
 await assert.rejects(engine.evaluate({proposalId:"proposal-1",scopeId:"workspace-a",baselineRef:"base",candidateRef:"candidate",benchmarkIds:ids,signal:{aborted:true}}),/cancelled/);
 assert.equal(calls,0);
});
test("validates constructor and request constraints",async()=>{
 assert.throws(()=>new EvolutionEngine(),/benchmarkRunner/);
 const engine=new EvolutionEngine({benchmarkRunner:async()=>[]});
 await assert.rejects(engine.evaluate({proposalId:"proposal-1",scopeId:"workspace-a",baselineRef:"same",candidateRef:"same",benchmarkIds:ids}),/must differ/);
});
