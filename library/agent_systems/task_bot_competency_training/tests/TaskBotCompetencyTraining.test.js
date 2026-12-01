import test from "node:test";
import assert from "node:assert/strict";
import {TaskBotCompetencyTrainingSystem,defaultTaskBotCompetencyTrainingSystem,TASK_BOT_CORE_COMPETENCIES} from "../index.js";
import {UnifiedBotRuntime} from "../../unified_bot_runtime/index.js";
const botIds=["research-analyst","study-tutor","software-engineer","document-analyst","content-studio","voice-assistant","multimodal-observer","project-coordinator","robotics-researcher"];
function reportFor(system,botId){
 const plan=system.getTrainingPlan(botId);
 const assessments=plan.requiredCompetencyIds.map(id=>{const blueprint=plan.assessmentBlueprint.find(item=>item.competencyId===id);return {
  competencyId:id,passed:true,score:0.95,evidence:"Independently checked held-out behavior against the acceptance criteria.",
  evidenceRefs:["review:"+botId+":"+id],caseIds:blueprint.caseIds.slice(0,3),heldOutCases:3
 };});
 return {checkpointId:"checkpoint-"+botId,evaluator:"independent-human-reviewer",datasetId:"approved-suite-"+botId,
  datasetFingerprint:"a".repeat(64),evaluationFingerprint:"b".repeat(64),heldOutCases:assessments.length*3,
  baselineMetrics:{overall_score:0.82},candidateMetrics:{overall_score:0.94},assessments};
}
test("all nine Task Bots and nine shared competencies are covered",()=>{
 const report=defaultTaskBotCompetencyTrainingSystem.getCoverageReport();
 assert.equal(report.status,"TASK_BOT_COVERAGE_COMPLETE");assert.equal(report.botCount,9);assert.equal(report.coveredBotCount,9);
 assert.deepEqual(report.coreCompetencies,TASK_BOT_CORE_COMPETENCIES);assert.equal(report.totalAssessmentDimensions,108);
 assert.equal(report.specialtyModuleCount,18);
});
test("each Bot has nine core competencies, two specialty modules and one quality gate",()=>{
 for(const id of botIds){const plan=defaultTaskBotCompetencyTrainingSystem.getTrainingPlan(id);
  assert.equal(plan.sharedCompetencies.length,9);assert.equal(plan.specialtyModules.length,2);assert.equal(plan.requiredCompetencyIds.length,12);
  assert.ok(plan.requiredCompetencyIds.includes("evidence_and_calibration"));assert.equal(plan.skillPrompt.activated,false);}
});
test("psychological_communication remains a backward-compatible alias",()=>{
 const system=new TaskBotCompetencyTrainingSystem(),report=reportFor(system,"study-tutor");
 report.assessments.find(item=>item.competencyId==="psychological_safety").competencyId="psychological_communication";
 assert.equal(system.evaluateCheckpoint("study-tutor",report).status,"CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW");
});
test("checkpoint requires 36 held-out cases and evidence for all 12 dimensions",()=>{
 const system=new TaskBotCompetencyTrainingSystem();
 for(const id of botIds){const result=system.evaluateCheckpoint(id,reportFor(system,id));
  assert.equal(result.status,"CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW",id);assert.equal(result.passedCompetencyCount,12);
  assert.equal(result.automaticPromotion,false);assert.equal(result.modelWeightTraining,"NOT_PERFORMED_ROLE_GUIDANCE_ONLY");}
});
test("checkpoint does not pass missing, unknown, ungrounded or below-baseline assessments",()=>{
 const system=new TaskBotCompetencyTrainingSystem(),missing=reportFor(system,"research-analyst");missing.assessments.pop();
 assert.equal(system.evaluateCheckpoint("research-analyst",missing).status,"ASSESSMENT_INCOMPLETE");
 const unknown=reportFor(system,"content-studio");unknown.assessments[0].competencyId="invented";
 assert.throws(()=>system.evaluateCheckpoint("content-studio",unknown),/Unknown competency/);
 const weak=reportFor(system,"robotics-researcher");weak.candidateMetrics.overall_score=0.84;
 assert.equal(system.evaluateCheckpoint("robotics-researcher",weak).status,"CHECKPOINT_NOT_PASSED");
 const badCases=reportFor(system,"voice-assistant");badCases.assessments[0].caseIds=["fake-1","fake-2","fake-3"];
 assert.equal(system.evaluateCheckpoint("voice-assistant",badCases).results[0].evidenceProvided,false);
});
test("all nine Bots get their own specialty instructions through UnifiedBotRuntime",async()=>{
 const bots=botIds.map(id=>({id,name:id,mission:"Training injection test",roles:["specialist"],workflow:["receive","execute","verify","respond"]}));
 let prompt="";
 const runtime=new UnifiedBotRuntime({bots,taskBotResourceLoader:false,conversation:{async reply(args){prompt=args.systemPrompt;return{ok:true,message:"done"};}}});
 for(const id of botIds){const plan=runtime.getBotTrainingPlan(id);const result=await runtime.run({botId:id,input:{text:"Explain this bounded task."}});
  assert.equal(result.ok,true);assert.ok(prompt.includes("TASK-BOT COMPETENCY TRAINING CONTRACT"));assert.ok(prompt.includes(plan.specialtyModules[0].id));
  assert.equal(runtime.getBotStatus(id).competencyTraining.status,"CURRICULUM_READY_TRAINING_NOT_VERIFIED");}
});
