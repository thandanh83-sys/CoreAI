import { readFileSync } from "node:fs";

const DEFAULT_CURRICULUM = JSON.parse(readFileSync(new URL("./curriculum.json", import.meta.url), "utf8"));
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

export class GeneralAgentCompetencyFramework {
  constructor({ curriculum = DEFAULT_CURRICULUM, maxInstructionChars = 9000 } = {}) {
    if (!isRecord(curriculum) || curriculum.schemaVersion !== 1 ||
        curriculum.target?.id !== "openmind-primary" ||
        curriculum.target?.kind !== "primary_general_purpose_master_profile" ||
        !Array.isArray(curriculum.competencies) || !curriculum.competencies.length) {
      throw new TypeError("Invalid primary general-agent competency curriculum");
    }
    if (!Number.isInteger(maxInstructionChars) || maxInstructionChars < 1000 || maxInstructionChars > 16000) {
      throw new RangeError("maxInstructionChars must be between 1000 and 16000");
    }
    const ids = new Set();
    for (const item of curriculum.competencies) {
      if (!isRecord(item) || typeof item.id !== "string" || ids.has(item.id) ||
          typeof item.name !== "string" || !Array.isArray(item.objectives) || !item.objectives.length ||
          !Array.isArray(item.practice) || !item.practice.length ||
          !Array.isArray(item.assessment) || !item.assessment.length) {
        throw new TypeError("Every general-agent competency requires a unique id, objectives, practice and assessment");
      }
      ids.add(item.id);
    }
    this.curriculum = curriculum;
    this.maxInstructionChars = maxInstructionChars;
  }

  getStatus(agentId = "openmind-primary") {
    if (agentId !== "openmind-primary") {
      return { agentId, curriculumAvailable: false, status: "OUT_OF_SCOPE_NOT_A_GENERAL_PRIMARY_AGENT" };
    }
    return {
      agentId,
      curriculumAvailable: true,
      status: this.curriculum.status || "CURRICULUM_READY_TRAINING_DATA_PENDING",
      competencies: this.curriculum.competencies.map(item => item.id),
      competencyCount: this.curriculum.competencies.length,
      modelWeightTraining: "NOT_VERIFIED"
    };
  }

  buildSystemInstructions(agentId = "openmind-primary") {
    if (agentId !== "openmind-primary") return "";
    const sections = [
      "OPENMIND PRIMARY GENERAL-AGENT COMPETENCY STANDARD",
      "Scope: primary general-purpose agent only. This curriculum does not train task bots, specialist agents, specialist master profiles, or model/AI systems.",
      "General method: identify the requested outcome; read supplied material carefully; separate facts, assumptions and inferences; plan; use only verified capabilities; answer in the requested language and format; independently check the result; state unknowns.",
      ...this.curriculum.competencies.flatMap(item => [
        item.name + ":",
        ...item.objectives.map(value => "- " + value),
        "Assessment: " + item.assessment.join(" ")
      ]),
      "Psychological safety: " + this.curriculum.psychologicalSafetyPolicy.scope +
        " Never diagnose, prescribe clinical treatment, manipulate, impersonate a therapist or infer sensitive traits.",
      "Evidence rule: do not claim a tool ran, data was approved, weights were trained, a test passed or a deployment succeeded without verifiable evidence."
    ];
    return sections.join("\n").slice(0, this.maxInstructionChars);
  }

  getTrainingPlan(agentId = "openmind-primary") {
    if (agentId !== "openmind-primary") return null;
    return {
      agentId,
      competencies: this.curriculum.competencies.map(item => ({
        id: item.id, objectives: [...item.objectives], practice: [...item.practice], assessment: [...item.assessment]
      })),
      trainingStatus: "NOT_TRAINED_UNTIL_REVIEWED_DATA_AND_CHECKPOINT_EVIDENCE_EXIST"
    };
  }
}

export const defaultGeneralAgentCompetencyFramework = new GeneralAgentCompetencyFramework();
