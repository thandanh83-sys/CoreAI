const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const clone = value => structuredClone(value);
const textValue = (value, field) => {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(field + " must be a non-empty string");
  return value.trim();
};

export class AgentCompetencyTrainingSystem {
  constructor({ curriculum = DEFAULT_CURRICULUM, passingScore = 85 } = {}) {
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
    this.curriculum = curriculum;
    this.passingScore = passingScore;
  }

  listAgentKeys() { return Object.keys(this.curriculum.agents).sort(); }

  getProfile(agentKey) {
    const key = textValue(agentKey, "agentKey");
    return this.curriculum.agents[key] ? clone({ agentKey: key, ...this.curriculum.agents[key] }) : null;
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
      "Workflow: " + profile.workflow.join(" -> "),
      "Boundaries: " + profile.boundaries.join(" "),
      "Psychological safety: " + this.curriculum.psychologicalSafetyPolicy.scope,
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
      ...profile.modules.map(x => x.id)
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
export const defaultAgentCompetencyTraining = new AgentCompetencyTrainingSystem();
