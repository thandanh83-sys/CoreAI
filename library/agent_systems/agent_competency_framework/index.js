import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DEFAULT_CURRICULUM = JSON.parse(readFileSync(new URL("./competency-curriculum.json", import.meta.url), "utf8"));
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const asText = (value, field) => {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(field + " must be a non-empty string");
  return value.trim();
};

export class AgentCompetencyFramework {
  constructor({ curriculum = DEFAULT_CURRICULUM, maxInstructionChars = 7000 } = {}) {
    if (!isRecord(curriculum) || curriculum.schemaVersion !== 1 ||
        !Array.isArray(curriculum.sharedCompetencies) || !isRecord(curriculum.agents)) {
      throw new TypeError("Invalid agent competency curriculum");
    }
    if (!Number.isInteger(maxInstructionChars) || maxInstructionChars < 1000 || maxInstructionChars > 12000) {
      throw new RangeError("maxInstructionChars must be between 1000 and 12000");
    }
    const ids = new Set();
    for (const competency of curriculum.sharedCompetencies) {
      if (!isRecord(competency) || typeof competency.id !== "string" || ids.has(competency.id) ||
          !Array.isArray(competency.objectives) || !competency.objectives.length ||
          !Array.isArray(competency.assessment) || !competency.assessment.length) {
        throw new TypeError("Every shared competency requires a unique id, objectives and assessment criteria");
      }
      ids.add(competency.id);
    }
    for (const [botId, profile] of Object.entries(curriculum.agents)) {
      if (!isRecord(profile) || typeof profile.specialty !== "string" ||
          !Array.isArray(profile.modules) || !profile.modules.length ||
          !Array.isArray(profile.workflow) || !profile.workflow.length ||
          !Array.isArray(profile.boundaries)) {
        throw new TypeError("Invalid competency profile: " + botId);
      }
      for (const module of profile.modules) {
        if (!isRecord(module) || typeof module.id !== "string" ||
            !Array.isArray(module.objectives) || !module.objectives.length ||
            !Array.isArray(module.assessment) || !module.assessment.length) {
          throw new TypeError("Invalid curriculum module for " + botId);
        }
      }
    }
    this.curriculum = curriculum;
    this.maxInstructionChars = maxInstructionChars;
  }

  listAgentIds() { return Object.keys(this.curriculum.agents).sort(); }

  getProfile(botId) {
    const id = asText(botId, "botId");
    const profile = this.curriculum.agents[id];
    if (!profile) return null;
    return structuredClone(profile);
  }

  getStatus(botId) {
    const profile = this.getProfile(botId);
    if (!profile) return { botId, curriculumAvailable: false, status: "CURRICULUM_NOT_REGISTERED" };
    return {
      botId,
      curriculumAvailable: true,
      status: "CURRICULUM_READY_TRAINING_NOT_VERIFIED",
      specialtyModules: profile.modules.length,
      sharedCompetencies: this.curriculum.sharedCompetencies.map(item => item.id),
      psychologicalSafety: "NON_CLINICAL_ONLY"
    };
  }

  buildSystemInstructions(botId) {
    const id = asText(botId, "botId");
    const profile = this.curriculum.agents[id];
    if (!profile) return "";
    const sections = [
      "OPENMIND COMPETENCY CURRICULUM (guidance, not proof of trained weights)",
      "Specialty: " + profile.specialty,
      "Shared competencies:",
      ...this.curriculum.sharedCompetencies.map(item =>
        "- " + item.name + ": " + item.objectives.join(" ")
      ),
      "Specialist modules:",
      ...profile.modules.flatMap(module => [
        "- " + module.id + ": " + module.objectives.join(" "),
        "  Practice: " + module.practice.join(" "),
        "  Acceptance: " + module.assessment.join(" ")
      ]),
      "Operational workflow: " + profile.workflow.join(" -> "),
      "Specialist boundaries: " + profile.boundaries.join(" "),
      "Psychological safety: " + this.curriculum.psychologicalSafetyPolicy.scope +
        " No diagnosis, clinical treatment, manipulation or therapist impersonation. Respect privacy."
    ];
    return sections.join("\n").slice(0, this.maxInstructionChars);
  }

  getTrainingPlan(botId) {
    const profile = this.getProfile(botId);
    if (!profile) return null;
    return {
      botId,
      modules: profile.modules.map(module => ({
        id: module.id,
        objectives: [...module.objectives],
        practice: [...module.practice],
        assessment: [...module.assessment]
      })),
      sharedCompetencies: this.curriculum.sharedCompetencies.map(item => ({
        id: item.id, objectives: [...item.objectives], assessment: [...item.assessment]
      })),
      trainingStatus: "NOT_TRAINED_UNTIL_REVIEWED_DATA_AND_CHECKPOINT_EVIDENCE_EXIST"
    };
  }
}

export const defaultAgentCompetencyFramework = new AgentCompetencyFramework();
