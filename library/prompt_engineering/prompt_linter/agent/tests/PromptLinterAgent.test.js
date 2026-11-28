import test from "node:test";
import assert from "node:assert/strict";
import { PromptLinterAgent } from "../index.js";
import { AgentRegistry } from "../../../../agent_systems/registry.js";

test("Prompt Linter is exposed through the CoreAI agent contract", () => {
  assert.equal(PromptLinterAgent.agentInfo.key, "prompt-linter");
  assert.ok(PromptLinterAgent.agentInfo.capabilities["prepare-prompt-evaluation"]);
});

test("manifest discovery registers Prompt Linter in AgentRegistry", () => {
  assert.equal(AgentRegistry.getAgent("prompt-linter"), PromptLinterAgent);
});

test("agent classifies a prompt through the local Python runtime", async () => {
  const result = await PromptLinterAgent.classifyPrompt({ prompt: "Hãy tạo bảng so sánh hai phương án" });
  assert.equal(result.main_task, "TABLE");
});

test("agent prepares a provider-free evaluation contract", async () => {
  const result = await PromptLinterAgent.prepareEvaluation({ prompt: "Hãy đánh giá prompt này" });
  assert.equal(result.generation_required, true);
  assert.equal(result.generation_provider, null);
  assert.match(result.instruction, /PROMPT-INJECTION BOUNDARY/);
});
