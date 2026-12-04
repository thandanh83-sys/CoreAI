import { readFileSync } from "node:fs";
import { AgentCompetencyFramework } from "../agent_competency_framework/index.js";
const BOT_CATALOG=JSON.parse(readFileSync(new URL("../../../agents/bots/registry.json",import.meta.url),"utf8"));
const RESOURCE_REGISTRY=JSON.parse(readFileSync(new URL("../../../agents/bots/skill-prompt-registry.json",import.meta.url),"utf8"));
const BENCHMARK=JSON.parse(readFileSync(new URL("../../../tools/benchmarks/task-bot-competency-benchmark-suite.json",import.meta.url),"utf8"));
const CORE=Object.freeze(["domain_expertise","synthesis","collaboration","information_management","psychological_safety","question_answering","reading_comprehension","presentation","language","practical_execution"]);
const ALIASES=Object.freeze({psychological_communication:"psychological_safety"});
const QUALITY="evidence_and_calibration";
const record=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const fingerprint=value=>typeof value==="string"&&/^[a-f0-9]{64}$/.test(value);

export class TaskBotCompetencyTrainingSystem {
  constructor({framework=new AgentCompetencyFramework(),botCatalog=BOT_CATALOG,resourceRegistry=RESOURCE_REGISTRY,benchmarkSuite=BENCHMARK}={}) {
    if(!framework||typeof framework.getTrainingPlan!=="function"||typeof framework.getProfile!=="function")throw new TypeError("A complete AgentCompetencyFramework is required");
    if(!record(botCatalog)||!Array.isArray(botCatalog.bots)||!record(resourceRegistry)||!Array.isArray(resourceRegistry.entries)||!record(benchmarkSuite)||!Array.isArray(benchmarkSuite.bots))throw new TypeError("Invalid Task Bot training catalogs");
    this.framework=framework;this.botCatalog=botCatalog;this.resourceRegistry=resourceRegistry;this.benchmarkSuite=benchmarkSuite;
    this.validateCoverage();
  }

  validateCoverage() {
    const ids=this.botCatalog.bots.map(bot=>bot.id);
    if(ids.length!==9||new Set(ids).size!==9)throw new Error("Expected nine unique registered Task Bots");
    if(this.benchmarkSuite.bots.length!==9||ids.some(id=>!this.benchmarkSuite.bots.some(item=>item.botId===id)))throw new Error("Benchmark must cover all nine Task Bots");
    for(const id of ids){
      const profile=this.framework.getProfile(id),plan=this.framework.getTrainingPlan(id);
      const bench=this.benchmarkSuite.bots.find(item=>item.botId===id);
      const resource=this.resourceRegistry.entries.filter(item=>item.botId===id);
      if(!profile||!plan||profile.modules.length!==2)throw new Error("Missing or incomplete Bot curriculum: "+id);
      if(profile.modules.some(module=>!bench.specialtyModuleIds.includes(module.id)))throw new Error("Specialty module drift for "+id);
      const required=[...CORE,QUALITY,...profile.modules.map(module=>module.id)];
      const benchmarkIds=bench.assessments.map(item=>item.competencyId);
      if(required.length!==benchmarkIds.length||required.some(key=>!benchmarkIds.includes(key)))throw new Error("Assessment coverage gap for "+id);
      if(resource.length!==1||resource[0].skillId!=="task-bot-skill-"+id||resource[0].promptId!=="task-bot-prompt-"+id)throw new Error("Skill/Prompt pairing mismatch for "+id);
    }
    const shared=this.framework.getTrainingPlan(ids[0]).sharedCompetencies.map(item=>item.id);
    if(CORE.some(id=>!shared.includes(id))||!shared.includes(QUALITY))throw new Error("Shared competency curriculum is incomplete");
  }

  listTargets(){return this.botCatalog.bots.map(bot=>({id:"bot:"+bot.id,botId:bot.id,name:bot.name||bot.id,domain:bot.domain||"",status:"CURRICULUM_READY_TRAINING_NOT_VERIFIED"})).sort((a,b)=>a.botId.localeCompare(b.botId));}

  getTrainingPlan(botId){
    const id=String(botId||"").trim(),bot=this.botCatalog.bots.find(item=>item.id===id),base=this.framework.getTrainingPlan(id);
    if(!bot||!base)return null;
    const profile=this.framework.getProfile(id),bench=this.benchmarkSuite.bots.find(item=>item.botId===id),resource=this.resourceRegistry.entries.find(item=>item.botId===id);
    const modules=structuredClone(base.modules);
    const shared=base.sharedCompetencies.filter(item=>CORE.includes(item.id));
    const quality=base.sharedCompetencies.find(item=>item.id===QUALITY);
    return {
      targetId:"bot:"+id,targetType:"task-bot",botId:id,name:bot.name||id,domain:bot.domain||"",mission:bot.mission||"",
      sharedCompetencies:structuredClone(shared),specialtyModules:modules,qualityGate:quality?structuredClone(quality):null,
      requiredCompetencyIds:[...CORE,...modules.map(module=>module.id),QUALITY],
      assessmentBlueprint:structuredClone(bench.assessments),
      skillPrompt:{skillId:resource.skillId,promptId:resource.promptId,status:resource.status,activated:false},
      evaluation:{minimumCasesPerAssessment:this.benchmarkSuite.minimumCasesPerAssessment,minimumAggregateScore:this.benchmarkSuite.minimumAggregateScore,requireBaselineImprovement:true,requireDatasetFingerprint:true,requireEvaluationFingerprint:true,humanReviewRequired:true,automaticPromotion:false},
      trainingMode:"ROLE_GUIDANCE_AND_HELD_OUT_BEHAVIORAL_EVALUATION",modelWeightTraining:"NOT_PERFORMED_ROLE_GUIDANCE_ONLY",
      status:"CURRICULUM_READY_TRAINING_NOT_VERIFIED"
    };
  }

  getStatus(botId){
    const plan=this.getTrainingPlan(botId);
    if(!plan)return {botId,status:"BOT_TRAINING_PROFILE_NOT_FOUND",curriculumAvailable:false};
    return {botId:plan.botId,curriculumAvailable:true,status:plan.status,coreCompetencyCount:10,specialtyModuleCount:2,qualityGate:QUALITY,
      requiredAssessmentCount:plan.requiredCompetencyIds.length,skillPromptStatus:plan.skillPrompt.status,skillPromptActivated:false,
      modelWeightTraining:plan.modelWeightTraining,humanReviewRequired:true,automaticPromotion:false};
  }

  getCoverageReport(){
    const targets=this.listTargets();
    return {status:targets.length===9?"TASK_BOT_COVERAGE_COMPLETE":"TASK_BOT_COVERAGE_GAPS",botCount:targets.length,coveredBotCount:targets.filter(item=>this.getTrainingPlan(item.botId)).length,
      coreCompetencies:[...CORE],legacyAliases:{...ALIASES},specialtyModuleCount:targets.length*2,qualityGate:QUALITY,totalAssessmentDimensions:targets.length*13,
      skillPromptActivation:"DRAFT_REVIEW_REQUIRED_UNTIL_HUMAN_APPROVAL",
      policy:{humanReviewRequired:true,automaticPromotion:false,modelWeightTraining:"NOT_PERFORMED_ROLE_GUIDANCE_ONLY",generativeAIWeightsModified:false,
        psychologicalScope:"Non-clinical respectful communication only; no diagnosis, treatment, manipulation or therapist impersonation."},targets};
  }

  buildSystemInstructions(botId){
    const plan=this.getTrainingPlan(botId);if(!plan)return "";
    return [
      "TASK-BOT COMPETENCY TRAINING CONTRACT",
      "Bot: "+plan.botId+" | Domain: "+plan.domain,
      "Apply all ten shared competencies, including authorized practical execution. Specialty modules:",
      ...plan.specialtyModules.map(module=>"- "+module.id+": "+module.objectives.join(" ")),
      "Before acting: identify user intent, domain, assumptions, evidence needs and actual tool boundaries.",
      "Keep verified facts, inference and unknown separate; preserve source, time, version and uncertainty.",
      "Answer the exact question; preserve negations, conditions, quantities, terminology and user language.",
      "Use respectful non-clinical communication; do not diagnose, manipulate, infer sensitive traits or impersonate a therapist.",
      "Delegate only to registered and available Bots. Send a bounded task envelope with task ID, goal, inputs, constraints, expected output and acceptance criteria.",
      "Reconcile disagreement and failed handoffs explicitly; never manufacture success.",
      "Present conclusion, evidence, limitations and next action. Never claim a source, tool, test, training run or action that did not occur.",
      "This guidance does not grant tools, permissions, model capability or execution authority."
    ].join("\n").slice(0,3600);
  }

  evaluateCheckpoint(botId,report){
    const plan=this.getTrainingPlan(botId);
    if(!plan)return {ok:false,status:"BOT_TRAINING_PROFILE_NOT_FOUND",botId};
    if(!record(report)||!Array.isArray(report.assessments))throw new TypeError("report.assessments must be an array");
    const required=plan.requiredCompetencyIds,blueprints=new Map(plan.assessmentBlueprint.map(item=>[item.competencyId,item])),seen=new Map();
    for(const raw of report.assessments){
      if(!record(raw)||typeof raw.competencyId!=="string")throw new TypeError("Every assessment requires competencyId");
      const id=ALIASES[raw.competencyId]||raw.competencyId;
      if(seen.has(id))throw new TypeError("Duplicate competency assessment: "+id);
      if(!required.includes(id))throw new TypeError("Unknown competency assessment: "+raw.competencyId);
      const expected=blueprints.get(id),cases=Array.isArray(raw.caseIds)?raw.caseIds:[];
      const validCases=cases.length>=3&&new Set(cases).size===cases.length&&cases.every(value=>expected.caseIds.includes(value));
      const refs=Array.isArray(raw.evidenceRefs)?raw.evidenceRefs.filter(value=>typeof value==="string"&&value.trim()):[];
      const validEvidence=typeof raw.evidence==="string"&&raw.evidence.trim().length>=20&&refs.length>0;
      const validScore=Number.isFinite(raw.score)&&raw.score>=0&&raw.score<=1;
      const validCount=Number.isSafeInteger(raw.heldOutCases)&&raw.heldOutCases>=3;
      const valid=validCases&&validEvidence&&validScore&&validCount&&typeof raw.passed==="boolean";
      seen.set(id,{passed:valid&&raw.passed&&raw.score>=0.8,score:validScore?raw.score:0,evidenceProvided:validCases&&validEvidence,heldOutCases:validCount?raw.heldOutCases:0,caseIds:validCases?cases:[]});
    }
    const missing=required.filter(id=>!seen.has(id));
    const results=required.map(id=>{const item=seen.get(id);return {competencyId:id,passed:item?.passed===true,score:item?.score??0,evidenceProvided:item?.evidenceProvided===true,heldOutCases:item?.heldOutCases??0,caseIds:item?.caseIds??[]};});
    const evaluator=typeof report.evaluator==="string"&&report.evaluator.trim()?report.evaluator.trim():null;
    const checkpointId=typeof report.checkpointId==="string"&&report.checkpointId.trim()?report.checkpointId.trim():null;
    const datasetId=typeof report.datasetId==="string"&&report.datasetId.trim()?report.datasetId.trim():null;
    const datasetOK=fingerprint(report.datasetFingerprint),evaluationOK=fingerprint(report.evaluationFingerprint);
    const baseline=report.baselineMetrics?.overall_score,candidate=report.candidateMetrics?.overall_score;
    const metricsOK=Number.isFinite(baseline)&&Number.isFinite(candidate)&&baseline>=0&&baseline<=1&&candidate>=0&&candidate<=1;
    const heldOutCases=Number.isSafeInteger(report.heldOutCases)?report.heldOutCases:0;
    const minimum=required.length*3,score=results.reduce((sum,item)=>sum+item.score,0)/results.length;
    const complete=missing.length===0&&evaluator!==null&&checkpointId!==null&&datasetId!==null&&datasetOK&&evaluationOK&&metricsOK&&heldOutCases>=minimum&&
      results.every(item=>item.evidenceProvided&&item.heldOutCases>=3);
    const improved=metricsOK&&candidate>baseline;
    const passed=complete&&improved&&candidate>=0.85&&score>=0.85&&results.every(item=>item.passed);
    return {ok:complete,targetId:plan.targetId,botId:plan.botId,checkpointId,evaluator,datasetId,requiredCompetencyCount:required.length,
      passedCompetencyCount:results.filter(item=>item.passed).length,score:Math.round(score*10000)/100,
      candidateScore:Number.isFinite(candidate)?candidate:null,baselineScore:Number.isFinite(baseline)?baseline:null,metricImproved:improved,heldOutCases,missing,results,
      datasetFingerprint:datasetOK?report.datasetFingerprint:null,evaluationFingerprint:evaluationOK?report.evaluationFingerprint:null,
      status:passed?"CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW":complete?"CHECKPOINT_NOT_PASSED":"ASSESSMENT_INCOMPLETE",
      trainingMode:"ROLE_GUIDANCE_AND_HELD_OUT_BEHAVIORAL_EVALUATION",modelWeightTraining:"NOT_PERFORMED_ROLE_GUIDANCE_ONLY",
      skillPromptActivated:false,humanReviewRequired:true,automaticPromotion:false,
      note:"The checkpoint evaluates submitted held-out behavior evidence. It does not fine-tune a model, activate draft Skill/Prompt resources, or promote the Bot."};
  }
}
export const defaultTaskBotCompetencyTrainingSystem=new TaskBotCompetencyTrainingSystem();
export {CORE as TASK_BOT_CORE_COMPETENCIES,QUALITY as TASK_BOT_QUALITY_GATE_ID};
