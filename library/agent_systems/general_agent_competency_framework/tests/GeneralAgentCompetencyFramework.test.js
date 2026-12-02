import test from "node:test";
import assert from "node:assert/strict";
import { GeneralAgentCompetencyFramework } from "../index.js";
const framework = new GeneralAgentCompetencyFramework();

test("only the primary general-purpose agent is in scope", () => {
  const status = framework.getStatus();
  assert.equal(status.agentId, "openmind-primary");
  assert.equal(status.curriculumAvailable, true);
  assert.equal(status.competencyCount, 11);
  assert.equal(framework.getStatus("study-tutor").curriculumAvailable, false);
  assert.equal(framework.getStatus("knowledge-master").curriculumAvailable, false);
});

test("all requested competency domains have objectives, practice and assessment", () => {
  const ids = new Set(framework.getTrainingPlan().competencies.map(item => item.id));
  for (const id of ["domain_expertise","synthesis","collaboration","information_management",
    "psychological_communication","question_answering","reading_comprehension","presentation",
    "language","evidence_calibration","practical_execution"]) assert.ok(ids.has(id), id);
});

test("instructions declare exclusions, evidence and psychological boundaries", () => {
  const prompt = framework.buildSystemInstructions();
  assert.match(prompt, /primary general-purpose agent only/);
  assert.match(prompt, /task bots, specialist agents/);
  assert.match(prompt, /Never diagnose/);
  assert.match(prompt, /without verifiable evidence/);
  assert.equal(framework.buildSystemInstructions("study-tutor"), "");
});

test("invalid curriculum and instruction limits are rejected", () => {
  assert.throws(() => new GeneralAgentCompetencyFramework({curriculum:{}}), /Invalid primary general-agent/);
  assert.throws(() => new GeneralAgentCompetencyFramework({maxInstructionChars:10}), /maxInstructionChars/);
});
