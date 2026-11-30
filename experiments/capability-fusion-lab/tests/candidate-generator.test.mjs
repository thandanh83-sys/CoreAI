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

const platformGroups = [
  { id: "agent-platforms", title: "Agent platforms", platform_kind: "agent_framework", platform_count: 3, modules: [{ id: "agent-platform-a", coreai_related_components: ["agent"] }] },
  { id: "client-platforms", title: "Client platforms", platform_kind: "client", platform_count: 2, modules: [{ id: "client-platform-a", coreai_related_components: ["agent", "search"] }] }
];
const proxyGroups = [
  { id: "model-routing", title: "Model routing", module_count: 4 }
];
const proxyModules = [
  { id: "proxy-a", group: "model-routing", integration_status: "COREAI_SUPPORT_CAPABILITY_ONLY", existing_coreai_components: ["library/data_and_model_adapters/model_provider_router/"] },
  { id: "proxy-b", group: "model-routing", integration_status: "PROPOSED_ADAPTER_NOT_IMPLEMENTED", existing_coreai_components: [] }
];

const fixture = () => generateCollisionCandidates({
  components, bots, registeredAgentIds: ["agent"], platformGroups, proxyGroups, proxyModules
});

test("generates same-type, same-domain and cross-domain component collisions", () => {
  const report = fixture();
  assert.equal(report.mode, "CANDIDATE_GENERATION_ONLY_NOT_EXECUTED");
  assert.ok(report.component_pairs.some(pair => pair.component_ids.join(",") === "knn,nb" && pair.families.includes("same_type:module")));
  assert.ok(report.component_pairs.some(pair => pair.component_ids.join(",") === "knn,nb" && pair.families.includes("same_category:machine_learning")));
  assert.ok(report.component_pairs.some(pair => pair.component_ids.join(",") === "agent,search" && pair.families.some(x => x.startsWith("cross_category:"))));
  assert.ok(report.component_pairs.every(pair => pair.executed === false));
});

test("keeps disabled components visible but blocked", () => {
  const report = fixture();
  assert.ok(report.component_pairs.some(pair => pair.status === "BLOCKED_DISABLED_COMPONENT" && pair.disabled_component_ids.includes("disabled")));
  assert.ok(report.bot_component_pairs.some(pair => pair.component_id === "disabled" && pair.status === "BLOCKED_DISABLED_COMPONENT"));
});

test("generates bot-to-bot candidates from native compositions, not archived source references", () => {
  const report = fixture();
  assert.equal(report.bot_pair_count, 1);
  assert.deepEqual(report.bot_pairs[0].bot_ids, ["research", "tutor"]);
  assert.deepEqual(report.bot_pairs[0].component_ids, ["agent", "nb", "search"]);
  assert.equal(report.bot_pairs[0].status, "BLUEPRINT_PAIR_REQUIRES_BOT_CONTRACT_AND_INTEGRATION_TEST");
  assert.equal(report.bot_pairs[0].executed, false);
});

test("generates bot + component, bot + agent, bot + platform and bot + proxy collisions", () => {
  const report = fixture();
  assert.equal(report.bot_component_pair_count, 10);
  assert.equal(report.bot_agent_pair_count, 2);
  assert.equal(report.bot_platform_pair_count, 4);
  assert.equal(report.bot_proxy_pair_count, 2);
  assert.ok(report.bot_component_pairs.some(pair => pair.bot_id === "research" && pair.component_id === "nb" && pair.status === "BOT_COMPONENT_EXTENSION_REQUIRES_CONTRACT_AND_INTEGRATION_TEST"));
  assert.ok(report.bot_agent_pairs.some(pair => pair.bot_id === "tutor" && pair.registered_agent_id === "agent" && pair.status === "BOT_AGENT_EXTENSION_REQUIRES_ROLE_CONTRACT_AND_TEST"));
  assert.ok(report.bot_platform_pairs.every(pair => pair.status === "REFERENCE_ONLY_REQUIRES_NATIVE_PLATFORM_ADAPTER"));
  assert.ok(report.bot_proxy_pairs.every(pair => pair.status === "REFERENCE_ONLY_REQUIRES_AUTHORIZED_PROXY_OR_GATEWAY_ADAPTER"));
});

test("platform + proxy group collisions remain reference-only", () => {
  const report = fixture();
  assert.equal(report.platform_proxy_pair_count, 2);
  assert.equal(report.platform_proxy_pairs[0].status, "REFERENCE_ONLY_REQUIRES_VENDOR_AND_TRANSPORT_ADAPTERS");
  assert.equal(report.platform_proxy_pairs[0].executed, false);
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
  assert.equal(report.bot_pair_count, 0);
  assert.equal(report.bot_composition_audit[0].status, "BLOCKED_UNKNOWN_NATIVE_REFERENCE");
  assert.deepEqual(report.bot_composition_audit[0].missing_component_ids, ["does-not-exist"]);
  assert.deepEqual(report.bot_composition_audit[0].missing_agent_ids, ["unknown-agent"]);
  assert.equal(report.bot_component_pair_count, components.length);
  assert.equal(report.bot_pairs.length, 0);
  const validPair = generateCollisionCandidates({ components, bots: [invalidBots[0], bots[0]], registeredAgentIds: ["agent"] });
  assert.equal(validPair.bot_pairs[0].status, "BLOCKED_UNKNOWN_NATIVE_REFERENCE");
  assert.deepEqual(validPair.bot_pairs[0].missing_component_ids, ["does-not-exist"]);
  assert.deepEqual(validPair.bot_pairs[0].missing_agent_ids, ["unknown-agent"]);
});

test("reports invalid platform and proxy references instead of silently accepting them", () => {
  const report = generateCollisionCandidates({
    components,
    bots: [],
    registeredAgentIds: [],
    platformGroups: [{
      id: "bad-platforms",
      modules: [{
        id: "platform-x",
        coreai_related_components: ["missing-component"]
      }]
    }],
    proxyGroups: [{ id: "bad-proxies", title: "Bad proxies", module_count: 1 }],
    proxyModules: [{
      id: "proxy-x",
      group: "bad-proxies",
      existing_coreai_components: ["library/not-a-real-component/"]
    }]
  });
  assert.equal(report.blocked_platform_group_count, 1);
  assert.equal(report.blocked_proxy_group_count, 1);
  assert.deepEqual(report.platform_group_audit[0].missing_component_ids, ["missing-component"]);
  assert.deepEqual(report.proxy_group_audit[0].missing_component_paths, ["library/not-a-real-component/"]);
});

test("rejects duplicated IDs inside a bot native composition", () => {
  const invalid = [{
    id: "duplicated",
    native_composition: {
      component_ids: ["agent", "agent"],
      registered_agent_ids: [],
      capability_gaps: []
    }
  }];
  assert.throws(() => generateCollisionCandidates({
    components,
    bots: invalid,
    registeredAgentIds: []
  }), /duplicate bot duplicated component reference id/);
});

test("agent-to-agent, platform-to-platform and proxy-to-proxy collisions are explicit", async () => {
  const report = await loadCollisionCandidates();
  assert.equal(report.agent_pair_count, 10);
  assert.equal(report.platform_group_pair_count, 28);
  assert.equal(report.proxy_group_pair_count, 21);
  assert.equal(report.platform_item_pair_count, 2450);
  assert.equal(report.proxy_item_pair_count, 2775);
  assert.ok(report.agent_pairs.every(pair => pair.status === "REGISTERED_AGENT_PAIR_REQUIRES_ROLE_CONTRACT_AND_INTEGRATION_TEST"));
  assert.ok(report.platform_item_pairs.every(pair => pair.status === "REFERENCE_ONLY_REQUIRES_VENDOR_ADAPTER_REVIEW"));
  assert.ok(report.proxy_item_pairs.every(pair => pair.status === "REFERENCE_ONLY_REQUIRES_AUTHORIZED_PROXY_OR_GATEWAY_REVIEW"));
  assert.ok(report.platform_group_pairs.every(pair => pair.executed === false));
  assert.ok(report.proxy_group_pairs.every(pair => pair.executed === false));
});

test("platform and proxy component references are audited against the native catalog", async () => {
  const report = await loadCollisionCandidates();
  assert.equal(report.blocked_platform_group_count, 0);
  assert.equal(report.blocked_proxy_group_count, 0);
  assert.ok(report.platform_group_audit.every(group => group.status === "PLATFORM_REFERENCES_VALID_REFERENCE_ONLY"));
  assert.ok(report.proxy_group_audit.every(group => group.status === "PROXY_REFERENCES_VALID_REFERENCE_ONLY"));
});

test("real OpenMind registry produces 36 bot pairs and reference group combinations", async () => {
  const report = await loadCollisionCandidates();
  assert.equal(report.source_bot_blueprint_count, 9);
  assert.equal(report.bot_composition_audit_count, 9);
  assert.ok(report.bot_composition_audit.every(item => item.status === "NATIVE_BLUEPRINT_REFERENCES_VALID_NO_RUNTIME"));
  assert.equal(report.bot_pair_count, 36);
  assert.equal(report.agent_pair_count, 10);
  assert.equal(report.bot_component_pair_count, report.source_bot_blueprint_count * report.source_component_count);
  assert.equal(report.bot_agent_pair_count, report.source_bot_blueprint_count * report.registered_agent_count);
  assert.equal(report.bot_platform_pair_count, report.source_bot_blueprint_count * report.platform_group_count);
  assert.equal(report.bot_proxy_pair_count, report.source_bot_blueprint_count * report.proxy_group_count);
  assert.equal(report.platform_proxy_pair_count, report.platform_group_count * report.proxy_group_count);
  assert.equal(report.platform_item_pair_count, 2450);
  assert.equal(report.proxy_item_pair_count, 2775);
  assert.equal(report.platform_group_pair_count, 28);
  assert.equal(report.proxy_group_pair_count, 21);
  const relationSections = [
    report.component_pairs, report.agent_pairs, report.bot_pairs, report.bot_component_pairs,
    report.bot_agent_pairs, report.bot_platform_pairs, report.bot_proxy_pairs,
    report.platform_item_pairs, report.proxy_item_pairs, report.platform_group_pairs,
    report.proxy_group_pairs, report.platform_proxy_pairs
  ];
  assert.equal(report.total_relation_records, relationSections.reduce((sum, section) => sum + section.length, 0));
  const componentExtensions = report.bot_component_pairs.filter(pair =>
    pair.status === "BOT_COMPONENT_EXTENSION_REQUIRES_CONTRACT_AND_INTEGRATION_TEST"
  ).length;
  const agentExtensions = report.bot_agent_pairs.filter(pair =>
    pair.status === "BOT_AGENT_EXTENSION_REQUIRES_ROLE_CONTRACT_AND_TEST"
  ).length;
  const declaredRelations = report.bot_component_pairs.filter(pair => pair.status === "ALREADY_IN_NATIVE_BLUEPRINT").length +
    report.bot_agent_pairs.filter(pair => pair.status === "ALREADY_IN_NATIVE_BLUEPRINT").length;
  assert.equal(report.candidate_hypotheses_count,
    report.component_pair_count + report.agent_pair_count + report.bot_pair_count + componentExtensions + agentExtensions);
  assert.equal(report.reference_only_relation_count,
    report.bot_platform_pair_count + report.bot_proxy_pair_count + report.platform_item_pair_count +
    report.proxy_item_pair_count + report.platform_group_pair_count + report.proxy_group_pair_count +
    report.platform_proxy_pair_count);
  assert.equal(report.already_declared_relation_count, declaredRelations);
  assert.equal(report.candidate_breakdown.component_pair_hypotheses, report.component_pair_count);
  assert.equal(report.candidate_breakdown.registered_agent_pair_hypotheses, report.agent_pair_count);
  assert.equal(report.candidate_breakdown.bot_pair_hypotheses, report.bot_pair_count);
  assert.equal(report.candidate_breakdown.bot_component_extension_hypotheses, componentExtensions);
  assert.equal(report.candidate_breakdown.bot_agent_extension_hypotheses, agentExtensions);
  assert.ok(report.component_pairs.every(pair => pair.evidence_class && pair.triage));
  assert.equal(report.component_pair_evidence_counts.DIRECT_DECLARED_DEPENDENCY, 32);
  assert.equal(report.component_pair_evidence_counts.SHARED_DECLARED_CAPABILITY || 0, 0);
  assert.equal(report.blocked_platform_group_count, 0);
  assert.equal(report.blocked_proxy_group_count, 0);
  assert.ok(report.component_pair_count > 100);
  assert.equal(report.blocked_bot_pair_count, 0);
  assert.ok(report.component_pairs.every(pair => pair.executed === false));
  assert.ok(report.bot_pairs.every(pair => pair.executed === false));
  assert.ok(report.bot_component_pairs.every(pair => pair.executed === false));
  assert.ok(report.bot_platform_pairs.every(pair => pair.status === "REFERENCE_ONLY_REQUIRES_NATIVE_PLATFORM_ADAPTER"));
  assert.ok(report.bot_proxy_pairs.every(pair => pair.status === "REFERENCE_ONLY_REQUIRES_AUTHORIZED_PROXY_OR_GATEWAY_ADAPTER"));
  assert.ok(report.platform_proxy_pairs.every(pair => pair.status === "REFERENCE_ONLY_REQUIRES_VENDOR_AND_TRANSPORT_ADAPTERS"));
});
