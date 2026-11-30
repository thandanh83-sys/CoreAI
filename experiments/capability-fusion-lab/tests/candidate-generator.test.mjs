import test from "node:test";
import assert from "node:assert/strict";
import { generateCollisionCandidates, loadCollisionCandidates } from "../candidate-generator.mjs";

const components = [
  { id: "nb", type: "module", category: "machine_learning", enabled: true, status: "enabled" },
  { id: "knn", type: "module", category: "machine_learning", enabled: true, status: "enabled" },
  { id: "agent", type: "agent", category: "agent_systems", enabled: true, status: "enabled" },
  { id: "search", type: "module", category: "knowledge_systems", enabled: true, status: "enabled" },
  { id: "disabled", type: "adapter", category: "adapters", enabled: false, status: "disabled" }
];

const bots = [
  {
    id: "research",
    native_composition: {
      component_ids: ["agent", "search"],
      registered_agent_ids: ["agent"],
      capability_gaps: ["No live retrieval connector."]
    }
  },
  {
    id: "tutor",
    native_composition: {
      component_ids: ["nb", "search"],
      registered_agent_ids: [],
      capability_gaps: ["No subject solver."]
    }
  }
];

test("generates same-type, same-domain and cross-domain component collisions", () => {
  const report = generateCollisionCandidates({ components, bots, registeredAgentIds: ["agent"] });
  assert.equal(report.mode, "CANDIDATE_GENERATION_ONLY_NOT_EXECUTED");
  assert.ok(report.component_pairs.some(pair => pair.component_ids.join(",") === "knn,nb" && pair.families.includes("same_type:module")));
  assert.ok(report.component_pairs.some(pair => pair.component_ids.join(",") === "knn,nb" && pair.families.includes("same_category:machine_learning")));
  assert.ok(report.component_pairs.some(pair => pair.component_ids.join(",") === "agent,search" && pair.families.some(x => x.startsWith("cross_category:"))));
  assert.ok(report.component_pairs.every(pair => pair.executed === false));
});

test("keeps disabled components visible but blocked", () => {
  const report = generateCollisionCandidates({ components, bots, registeredAgentIds: ["agent"] });
  assert.ok(report.component_pairs.some(pair => pair.status === "BLOCKED_DISABLED_COMPONENT" && pair.disabled_component_ids.includes("disabled")));
});

test("generates bot-to-bot candidates from native compositions, not archived source references", () => {
  const report = generateCollisionCandidates({ components, bots, registeredAgentIds: ["agent"] });
  assert.equal(report.bot_pair_count, 1);
  assert.deepEqual(report.bot_pairs[0].bot_ids, ["research", "tutor"]);
  assert.deepEqual(report.bot_pairs[0].component_ids, ["agent", "nb", "search"]);
  assert.equal(report.bot_pairs[0].status, "BLUEPRINT_PAIR_REQUIRES_BOT_CONTRACT_AND_INTEGRATION_TEST");
  assert.equal(report.bot_pairs[0].executed, false);
});

test("rejects unknown native component and registered agent references", () => {
  const invalidBots = [{
    id: "bad",
    native_composition: {
      component_ids: ["does-not-exist"],
      registered_agent_ids: ["unknown-agent"],
      capability_gaps: []
    }
  }];
  const report = generateCollisionCandidates({ components, bots: invalidBots, registeredAgentIds: ["agent"] });
  assert.deepEqual(report.bot_pairs, []);
  const validPair = generateCollisionCandidates({
    components,
    bots: [invalidBots[0], bots[0]],
    registeredAgentIds: ["agent"]
  });
  assert.equal(validPair.bot_pairs[0].status, "BLOCKED_UNKNOWN_NATIVE_REFERENCE");
  assert.deepEqual(validPair.bot_pairs[0].missing_component_ids, ["does-not-exist"]);
  assert.deepEqual(validPair.bot_pairs[0].missing_agent_ids, ["unknown-agent"]);
});

test("real OpenMind registry produces all 36 pairs from nine bot blueprints", async () => {
  const report = await loadCollisionCandidates();
  assert.equal(report.source_bot_blueprint_count, 9);
  assert.equal(report.bot_pair_count, 36);
  assert.ok(report.component_pair_count > 100);
  assert.equal(report.blocked_bot_pair_count, 0);
  assert.ok(report.component_pairs.every(pair => pair.executed === false));
  assert.ok(report.bot_pairs.every(pair => pair.executed === false));
  assert.ok(report.bot_pairs.every(pair => pair.status === "BLUEPRINT_PAIR_REQUIRES_BOT_CONTRACT_AND_INTEGRATION_TEST"));
});
