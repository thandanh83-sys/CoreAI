const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const clone = value => structuredClone(value);
const normalizeResourceStatus = value => String(value ?? "").trim().replace(/[- ]+/g,"_").toUpperCase();
const ACTIVATABLE_RESOURCE_STATUSES = new Set(["APPROVED","ACTIVE","PUBLISHED"]);

function parseResourceFrontmatter(source,path) {
  const match=String(source).match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if(!match)throw new Error("Missing or invalid Skill/Prompt frontmatter: "+path);
  const fields={};
  for(const line of match[1].split(/\r?\n/)){
    const index=line.indexOf(":");
    if(index<1)continue;
    const key=line.slice(0,index).trim();
    const raw=line.slice(index+1).trim();
    if(raw.startsWith("[")&&raw.endsWith("]")){
      try{fields[key]=JSON.parse(raw);}catch{throw new Error("Invalid frontmatter array "+key+" in "+path);}
    }else if((raw.startsWith('"')&&raw.endsWith('"'))||(raw.startsWith("'")&&raw.endsWith("'"))){
      fields[key]=raw.slice(1,-1);
    }else fields[key]=raw;
  }
  return {fields,body:String(source).slice(match[0].length).trim()};
}

const textValue = (value, field) => {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(field + " must be a non-empty string");
  return value.trim();
};

export class AgentCompetencyTrainingSystem {
  constructor({ curriculum = DEFAULT_CURRICULUM, skillPromptRegistry = DEFAULT_SKILL_PROMPT_REGISTRY, passingScore = 85, resourceReader = null } = {}) {
    if (!isRecord(curriculum) || curriculum.schemaVersion !== 1 ||
        !Array.isArray(curriculum.sharedCompetencies) || !isRecord(curriculum.agents) ||
        !isRecord(curriculum.qualityGate)) throw new TypeError("Invalid registered-agent competency curriculum");
    if (!Number.isFinite(passingScore) || passingScore < 1 || passingScore > 100) throw new RangeError("passingScore must be 1..100");
    const ids = new Set();
    for (const item of curriculum.sharedCompetencies) {
      if (!isRecord(item) || typeof item.id !== "string" || ids.has(item.id) ||
          !Array.isArray(item.objectives) || !item.objectives.length ||
          !Array.isArray(item.practice) || !item.practice.length ||
          !Array.isArray(item.assessment) || !item.assessment.length) throw new TypeError("Invalid or duplicate shared competency");
      ids.add(item.id);
    }
    for (const [key, profile] of Object.entries(curriculum.agents)) {
      if (!isRecord(profile) || typeof profile.componentId !== "string" ||
          !Array.isArray(profile.modules) || !profile.modules.length ||
          !Array.isArray(profile.workflow) || !profile.workflow.length ||
          !Array.isArray(profile.boundaries)) throw new TypeError("Invalid agent profile: " + key);
      const moduleIds = new Set();
      for (const module of profile.modules) {
        if (!isRecord(module) || typeof module.id !== "string" || moduleIds.has(module.id) ||
            !Array.isArray(module.objectives) || !module.objectives.length ||
            !Array.isArray(module.practice) || !module.practice.length ||
            !Array.isArray(module.assessment) || !module.assessment.length) throw new TypeError("Invalid module in " + key);
        moduleIds.add(module.id);
      }
    }
    if (!isRecord(skillPromptRegistry) || skillPromptRegistry.schemaVersion !== 1 || !Array.isArray(skillPromptRegistry.entries)) throw new TypeError("Invalid agent skill/prompt registry");
    const allIds=new Set(), skillPaths=new Set(), promptPaths=new Set();
    for (const entry of skillPromptRegistry.entries) {
      if (!isRecord(entry) || !["shared","specialty"].includes(entry.scope) || !Array.isArray(entry.agentKeys) || !entry.agentKeys.length ||
          typeof entry.skillId!=="string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.skillId) ||
          typeof entry.promptId!=="string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.promptId) ||
          typeof entry.skillPath!=="string" || !entry.skillPath.startsWith("skills/") || entry.skillPath.includes("..") ||
          typeof entry.promptPath!=="string" || !entry.promptPath.startsWith("prompts/") || entry.promptPath.includes("..") ||
          typeof entry.competencyId!=="string") throw new TypeError("Invalid skill/prompt registry entry");
      for (const id of [entry.skillId,entry.promptId]) { if(allIds.has(id))throw new TypeError("Duplicate skill/prompt ID: "+id); allIds.add(id); }
      if(skillPaths.has(entry.skillPath)||promptPaths.has(entry.promptPath))throw new TypeError("Duplicate skill/prompt file path");
      skillPaths.add(entry.skillPath); promptPaths.add(entry.promptPath);
      for (const key of entry.agentKeys) {
        const profile=curriculum.agents[key];
        if(!profile)throw new TypeError("Skill/prompt references Agent outside training scope: "+key);
        if(entry.scope==="specialty"&&(!entry.moduleId||!profile.modules.some(module=>module.id===entry.moduleId)))throw new TypeError("Unknown specialty module for "+key);
        if(entry.scope==="shared"&&!curriculum.sharedCompetencies.some(item=>item.id===entry.competencyId))throw new TypeError("Unknown shared competency: "+entry.competencyId);
      }
      if(entry.scope==="specialty"&&entry.agentKeys.length!==1)throw new TypeError("Specialty resources must target exactly one Agent");
    }
    this.curriculum=curriculum;
    this.skillPromptRegistry=skillPromptRegistry;
    if(resourceReader!==null&&typeof resourceReader!=="function")throw new TypeError("resourceReader must be a function or null");
    this.passingScore=passingScore;
    this.resourceReader=resourceReader;
  }

  listAgentKeys() { return Object.keys(this.curriculum.agents).sort(); }

  getProfile(agentKey) {
    const key = textValue(agentKey, "agentKey");
    return this.curriculum.agents[key] ? clone({ agentKey: key, ...this.curriculum.agents[key] }) : null;
  }

  listSkillPromptPairs(agentKey) {
    const key=textValue(agentKey,"agentKey");
    if(!this.curriculum.agents[key])return [];
    return this.skillPromptRegistry.entries.filter(entry=>entry.agentKeys.includes(key)).map(entry=>clone(entry));
  }
  listSkills(agentKey) { return this.listSkillPromptPairs(agentKey).map(({skillId,skillPath,promptId,scope,competencyId,moduleId})=>({id:skillId,path:skillPath,promptId,scope,competencyId,moduleId})); }
  listPrompts(agentKey) { return this.listSkillPromptPairs(agentKey).map(({promptId,promptPath,skillId,scope,competencyId,moduleId})=>({id:promptId,path:promptPath,skillId,scope,competencyId,moduleId})); }
  _readTrainingResource(path,prefix) {
    if(typeof path!=="string"||!path.startsWith(prefix+"/")||path.includes("..")||path.startsWith("/"))throw new TypeError("Invalid training resource path");
    const content=this.resourceReader?this.resourceReader(path):readFileSync(new URL("../../../"+path,import.meta.url),"utf8");
    if(typeof content!=="string")throw new TypeError("Training resource reader must return text");
    return content;
  }
  getSkill(skillId) { const entry=this.skillPromptRegistry.entries.find(item=>item.skillId===skillId); return entry?{...clone(entry),id:entry.skillId,content:this._readTrainingResource(entry.skillPath,"skills")}:null; }
  getPrompt(promptId) { const entry=this.skillPromptRegistry.entries.find(item=>item.promptId===promptId); return entry?{...clone(entry),id:entry.promptId,content:this._readTrainingResource(entry.promptPath,"prompts")}:null; }

  getApprovedRuntimeBundle(agentKey,{maxChars=20000}={}) {
    const key=textValue(agentKey,"agentKey");
    if(!this.curriculum.agents[key])return {agentKey:key,status:"AGENT_NOT_IN_TRAINING_SCOPE",loaded:false,skills:[],prompts:[],pairs:[],blockedPairs:[]};
    if(!Number.isInteger(maxChars)||maxChars<1000||maxChars>40000)throw new RangeError("maxChars must be 1000..40000");
    const registryStatus=normalizeResourceStatus(this.skillPromptRegistry.status);
    if(!ACTIVATABLE_RESOURCE_STATUSES.has(registryStatus)){
      return {agentKey:key,status:registryStatus||"DRAFT_REVIEW_REQUIRED",loaded:false,skills:[],prompts:[],pairs:[],blockedPairs:[],reason:"AGENT_SKILL_PROMPT_REGISTRY_NOT_APPROVED"};
    }
    const skills=[],prompts=[],pairs=[],blockedPairs=[];
    let totalChars=0;
    for(const entry of this.listSkillPromptPairs(key)){
      const entryStatus=normalizeResourceStatus(entry.status||registryStatus);
      if(!ACTIVATABLE_RESOURCE_STATUSES.has(entryStatus)){
        blockedPairs.push({skillId:entry.skillId,promptId:entry.promptId,status:entryStatus||"DRAFT_REVIEW_REQUIRED"});
        continue;
      }
      const skill=parseResourceFrontmatter(this._readTrainingResource(entry.skillPath,"skills"),entry.skillPath);
      const prompt=parseResourceFrontmatter(this._readTrainingResource(entry.promptPath,"prompts"),entry.promptPath);
      const sf=skill.fields,pf=prompt.fields;
      const valid=sf.id===entry.skillId&&sf.kind==="agent-skill"&&sf.prompt_id===entry.promptId&&
        pf.id===entry.promptId&&pf.kind==="agent-prompt"&&pf.skill_id===entry.skillId&&
        Array.isArray(sf.agent_keys)&&sf.agent_keys.includes(key)&&Array.isArray(pf.agent_keys)&&pf.agent_keys.includes(key)&&
        sf.scope===entry.scope&&pf.scope===entry.scope&&sf.competency_id===entry.competencyId&&pf.competency_id===entry.competencyId&&
        (!entry.moduleId||(sf.module_id===entry.moduleId&&pf.module_id===entry.moduleId));
      if(!valid)throw new Error("Approved Agent Skill/Prompt contract mismatch for "+key+": "+entry.skillPath);
      const skillStatus=normalizeResourceStatus(sf.status),promptStatus=normalizeResourceStatus(pf.status);
      if(!ACTIVATABLE_RESOURCE_STATUSES.has(skillStatus)||!ACTIVATABLE_RESOURCE_STATUSES.has(promptStatus)){
        blockedPairs.push({skillId:entry.skillId,promptId:entry.promptId,status:"FRONTMATTER_NOT_APPROVED"});
        continue;
      }
      totalChars+=skill.body.length+prompt.body.length;
      if(totalChars>maxChars)throw new RangeError("Approved Agent Skill/Prompt guidance exceeds the configured character limit");
      skills.push({id:entry.skillId,path:entry.skillPath,scope:entry.scope,competencyId:entry.competencyId,moduleId:entry.moduleId||null,content:skill.body});
      prompts.push({id:entry.promptId,path:entry.promptPath,scope:entry.scope,competencyId:entry.competencyId,moduleId:entry.moduleId||null,content:prompt.body});
      pairs.push({skillId:entry.skillId,promptId:entry.promptId,scope:entry.scope,competencyId:entry.competencyId,moduleId:entry.moduleId||null});
    }
    return {
      agentKey:key,status:pairs.length?(blockedPairs.length?"PARTIALLY_ACTIVE":"ACTIVE"):"NO_APPROVED_RESOURCE_PAIRS",
      loaded:pairs.length>0,skills,prompts,pairs,blockedPairs,
      note:"Only approved, frontmatter-verified Agent guidance is loaded; this does not train model weights or grant execution permissions."
    };
  }

  getTrainingBundle(agentKey) {
    const pairs=this.listSkillPromptPairs(agentKey);
    if(!pairs.length)return null;
    return {agentKey,status:"DRAFT_REVIEW_REQUIRED",skills:pairs.map(item=>this.getSkill(item.skillId)),prompts:pairs.map(item=>this.getPrompt(item.promptId)),note:"Draft guidance and prompts only; not evidence of model-weight training or verified agent mastery."};
  }

  getProfileByComponentId(componentId) {
    const id = textValue(componentId, "componentId");
    const entry = Object.entries(this.curriculum.agents).find(([, profile]) => profile.componentId === id);
    return entry ? this.getProfile(entry[0]) : null;
  }

  getStatus(agentKey) {
    const profile = this.getProfile(agentKey);
    if (!profile) return { agentKey, curriculumAvailable: false, status: "AGENT_NOT_IN_TRAINING_SCOPE" };
    return {
      agentKey,
      componentId: profile.componentId,
      curriculumAvailable: true,
      sharedCompetencyCount: this.curriculum.sharedCompetencies.length,
      specialtyModuleCount: profile.modules.length,
      skillCount: this.listSkills(agentKey).length,
      promptCount: this.listPrompts(agentKey).length,
      status: "CURRICULUM_READY_ASSESSMENT_EVIDENCE_PENDING",
      modelWeightTraining: "NOT_PERFORMED_OR_VERIFIED"
    };
  }

  getCompetencyContract(agentKey, { maxChars = 12000 } = {}) {
    const profile = this.getProfile(agentKey);
    if (!profile) return null;
    const status = this.getStatus(agentKey);
    return {
      agentKey,
      componentId: profile.componentId,
      status: status.status,
      sharedCompetencyIds: this.curriculum.sharedCompetencies.map(item => item.id),
      specialtyModuleIds: profile.modules.map(item => item.id),
      qualityGateCompetencyId: this.curriculum.qualityGate?.id || "evidence_calibration",
      requiredCompetencyIds: [
        ...this.curriculum.sharedCompetencies.map(item => item.id),
        ...profile.modules.map(item => item.id),
        this.curriculum.qualityGate?.id || "evidence_calibration"
      ],
      skillIds: this.listSkills(agentKey).map(item => item.id),
      promptIds: this.listPrompts(agentKey).map(item => item.id),
      instructions: this.buildInstructions(agentKey, { maxChars }),
      boundaries: [...profile.boundaries],
      modelWeightTraining: "NOT_PERFORMED_OR_VERIFIED"
    };
  }

  auditRegistryComponents(components) {
    if (!Array.isArray(components)) throw new TypeError("components must be an array");
    const scope = this.curriculum.scope || {};
    const excludedKeys = new Set(scope.excludedAgentKeys || []);
    const excludedIds = new Set(scope.excludedComponentIds || []);
    const excludedTags = new Set(scope.excludedTags || []);
    const normalized = components.map(item => {
      const manifest = isRecord(item?.manifest) ? item.manifest : item;
      return {
        id: item?.id || manifest?.id || null,
        type: item?.type || manifest?.type || null,
        enabled: item?.enabled ?? manifest?.enabled ?? true,
        agentKey: manifest?.agent_key || item?.agent_key || item?.agentKey || null,
        tags: Array.isArray(manifest?.tags) ? manifest.tags : (Array.isArray(item?.tags) ? item.tags : [])
      };
    });
    const registered = normalized.filter(item => item.type === "agent" && item.enabled !== false);
    const excluded = registered.filter(item =>
      excludedKeys.has(item.agentKey) ||
      excludedIds.has(item.id) ||
      item.tags.some(tag => excludedTags.has(tag))
    );
    const invalidAgentComponents = registered.filter(item => !excluded.includes(item) && (typeof item.agentKey !== "string" || !item.agentKey.trim()));
    const eligible = registered.filter(item => !excluded.includes(item) && typeof item.agentKey === "string" && item.agentKey.trim());
    const eligibleAgentKeys = [...new Set(eligible.map(item => item.agentKey))].sort();
    const coveredAgentKeys = eligibleAgentKeys.filter(key => Boolean(this.curriculum.agents[key]));
    const uncoveredAgentKeys = eligibleAgentKeys.filter(key => !this.curriculum.agents[key]);
    const staleProfileKeys = Object.keys(this.curriculum.agents).filter(key => !eligibleAgentKeys.includes(key)).sort();
    return {
      status: uncoveredAgentKeys.length || staleProfileKeys.length || invalidAgentComponents.length ? "COVERAGE_GAPS" : "COVERAGE_COMPLETE",
      registeredEnabledAgentCount: registered.length,
      eligibleAgentKeys,
      coveredAgentKeys,
      uncoveredAgentKeys,
      staleProfileKeys,
      excludedAgentKeys: excluded.map(item => item.agentKey).filter(Boolean).sort(),
      excludedComponentIds: excluded.map(item => item.id).filter(Boolean).sort(),
      invalidAgentComponentIds: invalidAgentComponents.map(item => item.id).filter(Boolean).sort(),
      nonAgentComponentsIgnored: normalized.filter(item => item.type !== "agent").length
    };
  }

  getTrainingPlan(agentKey) {
    const profile = this.getProfile(agentKey);
    if (!profile) return null;
    return {
      agentKey,
      componentId: profile.componentId,
      sharedCompetencies: clone(this.curriculum.sharedCompetencies),
      qualityGate: clone(this.curriculum.qualityGate),
      skills: this.listSkills(agentKey),
      prompts: this.listPrompts(agentKey),
      specialtyModules: clone(profile.modules),
      workflow: [...profile.workflow],
      boundaries: [...profile.boundaries],
      trainingStatus: "NOT_VERIFIED_UNTIL_EVIDENCED_CHECKPOINTS_PASS"
    };
  }

  buildInstructions(agentKey, { maxChars = 12000 } = {}) {
    const profile = this.getProfile(agentKey);
    if (!profile) return "";
    if (!Number.isInteger(maxChars) || maxChars < 1000 || maxChars > 20000) throw new RangeError("maxChars must be 1000..20000");
    const sections = [
      "OPENMIND REGISTERED-AGENT COMPETENCY CONTRACT (operational guidance; not model-weight training)",
      "Agent: " + agentKey,
      "Specialty: " + profile.specialty,
      "Shared competencies:",
      ...this.curriculum.sharedCompetencies.flatMap(item => [item.name + ":", ...item.objectives.map(x => "- " + x), "Acceptance: " + item.assessment.join(" ")]),
      "Specialty modules:",
      ...profile.modules.flatMap(item => [item.id + ":", ...item.objectives.map(x => "- " + x), "Practice: " + item.practice.join(" "), "Acceptance: " + item.assessment.join(" ")]),
      "Skill IDs: " + this.listSkills(agentKey).map(item=>item.id).join(", "),
      "Prompt IDs: " + this.listPrompts(agentKey).map(item=>item.id).join(", "),
      "Workflow: " + profile.workflow.join(" -> "),
      "Boundaries: " + profile.boundaries.join(" "),
      "Psychological safety: " + this.curriculum.psychologicalSafetyPolicy.scope,
      "Evidence gate: " + (this.curriculum.qualityGate?.name || "evidence calibration"),
      ...(this.curriculum.qualityGate?.objectives || []).map(x => "- " + x),
      "Evidence acceptance: " + (this.curriculum.qualityGate?.assessment || []).join(" "),
      "Evidence: never claim a capability, test, deployment or training result without a verifiable record."
    ];
    return sections.join("\n").slice(0, maxChars);
  }

  evaluateCheckpoint(agentKey, report) {
    const profile = this.getProfile(agentKey);
    if (!profile) return { ok: false, status: "AGENT_NOT_IN_TRAINING_SCOPE", score: 0, missing: [] };
    if (!isRecord(report) || !Array.isArray(report.assessments)) throw new TypeError("report.assessments must be an array");
    const required = [
      ...this.curriculum.sharedCompetencies.map(x => x.id),
      ...profile.modules.map(x => x.id),
      this.curriculum.qualityGate?.id || "evidence_calibration"
    ];
    const seen = new Map();
    for (const item of report.assessments) {
      if (!isRecord(item) || typeof item.competencyId !== "string") throw new TypeError("Each assessment requires competencyId");
      if (seen.has(item.competencyId)) throw new TypeError("Duplicate assessment: " + item.competencyId);
      if (!required.includes(item.competencyId)) throw new TypeError("Unknown competency: " + item.competencyId);
      const valid = typeof item.passed === "boolean" && typeof item.evidence === "string" && item.evidence.trim().length >= 12;
      seen.set(item.competencyId, { passed: valid && item.passed, evidenceProvided: valid, evidence: valid ? item.evidence.trim() : null });
    }
    const missing = required.filter(id => !seen.has(id));
    const results = required.map(id => {
      const result = seen.get(id);
      return { competencyId: id, passed: result?.passed === true, evidenceProvided: result?.evidenceProvided === true };
    });
    const score = required.length ? Math.round(results.filter(x => x.passed).length / required.length * 100) : 0;
    const evaluator = typeof report.evaluator === "string" && report.evaluator.trim() ? report.evaluator.trim() : null;
    const checkpointId = typeof report.checkpointId === "string" && report.checkpointId.trim() ? report.checkpointId.trim() : null;
    const complete = missing.length === 0 && evaluator !== null && checkpointId !== null;
    const passed = complete && score >= this.passingScore && results.every(x => x.passed);
    return {
      ok: complete,
      agentKey,
      componentId: profile.componentId,
      checkpointId,
      evaluator,
      score,
      passingScore: this.passingScore,
      requiredCompetencyCount: required.length,
      passedCompetencyCount: results.filter(x => x.passed).length,
      missing,
      results,
      status: passed ? "CHECKPOINT_PASSED_PENDING_HUMAN_REVIEW" : complete ? "CHECKPOINT_NOT_PASSED" : "ASSESSMENT_INCOMPLETE",
      modelWeightTraining: "NOT_PERFORMED_OR_VERIFIED",
      note: "A passing rubric checkpoint is not evidence of model-weight training or production readiness."
    };
  }
}

import { readFileSync } from "node:fs";
const DEFAULT_CURRICULUM = JSON.parse(readFileSync(new URL("./curriculum.json", import.meta.url), "utf8"));
const DEFAULT_SKILL_PROMPT_REGISTRY = JSON.parse(readFileSync(new URL("./skill-prompt-registry.json", import.meta.url), "utf8"));
export const defaultAgentCompetencyTraining = new AgentCompetencyTrainingSystem();
