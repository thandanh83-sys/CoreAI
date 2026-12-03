import test from "node:test";
import assert from "node:assert/strict";
import { AgentCompetencyFramework } from "../index.js";
import { UnifiedBotRuntime } from "../../unified_bot_runtime/index.js";

const framework = new AgentCompetencyFramework();

test("curriculum covers all nine registered bots", () => {
  assert.deepEqual(framework.listAgentIds(), [
    "content-studio","document-analyst","multimodal-observer","project-coordinator",
    "research-analyst","robotics-researcher","software-engineer","study-tutor","voice-assistant"
  ]);
  for (const id of framework.listAgentIds()) {
    assert.equal(framework.getStatus(id).curriculumAvailable, true);
    assert.ok(framework.getTrainingPlan(id).modules.length > 0);
  }
});

test("all bots receive all eleven shared competencies, including the nine requested skill areas", () => {
  for (const id of framework.listAgentIds()) {
    const prompt = framework.buildSystemInstructions(id);
    assert.match(prompt, /Tổng hợp và tư duy hệ thống/);
    assert.match(prompt, /Phối hợp đa agent/);
    assert.match(prompt, /Quản lý thông tin và tri thức/);
    assert.match(prompt, /Giao tiếp và hiểu biết tâm lý an toàn/);
    assert.match(prompt, /Năng lực chuyên môn đa lĩnh vực/);
    assert.match(prompt, /Năng lực trả lời câu hỏi/);
    assert.match(prompt, /Năng lực đọc hiểu/);
    assert.match(prompt, /Năng lực trình bày/);
    assert.match(prompt, /Năng lực ngôn ngữ và đa ngôn ngữ/);
    assert.match(prompt, /Năng lực thực thi thực tế/);
    assert.match(prompt, /No diagnosis/);
  }
});

test("specialist prompt includes its domain objectives and operational limits", () => {
  assert.match(framework.buildSystemInstructions("study-tutor"), /Sư phạm/);
  assert.match(framework.buildSystemInstructions("study-tutor"), /Không làm bài kiểm tra thay người học/);
  assert.match(framework.buildSystemInstructions("robotics-researcher"), /Không điều khiển actuator/);
  assert.equal(framework.getStatus("unknown-agent").curriculumAvailable, false);
});

test("framework rejects malformed curricula and invalid instruction limits", () => {
  assert.throws(() => new AgentCompetencyFramework({curriculum:{}}), /Invalid agent competency curriculum/);
  assert.throws(() => new AgentCompetencyFramework({maxInstructionChars:10}), /maxInstructionChars/);
  assert.throws(() => framework.getProfile(" "), /botId/);
});

test("bot competency curriculum is reference material and cannot start a bot runtime", () => {
  assert.match(framework.buildSystemInstructions("study-tutor"), /Giải thích theo bước/);
  assert.throws(
    () => new UnifiedBotRuntime({ bots: [{ id: "study-tutor" }], competencyFramework: framework }),
    error => error?.code === "SINGLE_INTELLIGENCE_ONLY"
  );
});
