import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { asArray, validateUnique } from "./candidate-generator-shared.mjs";
import { buildComponentCandidates } from "./component-candidate-builder.mjs";
import { buildBotRelations } from "./bot-candidate-builder.mjs";
import { buildPlatformProxyRelations } from "./platform-proxy-candidate-builder.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export function generateCollisionCandidates({
  components,
  bots,
  registeredAgentIds = [],
  platformGroups = [],
  proxyGroups = [],
  proxyModules = []
} = {}) {
  asArray(components, "components");
  asArray(bots, "bots");
  asArray(registeredAgentIds, "registeredAgentIds");
  asArray(platformGroups, "platformGroups");
  asArray(proxyGroups, "proxyGroups");
  asArray(proxyModules, "proxyModules");

  validateUnique(components, "id", "component");
  validateUnique(bots, "id", "bot");
  validateUnique(platformGroups, "id", "platform group");
  validateUnique(proxyGroups, "id", "proxy group");

  const componentById = new Map(components.map(component => [component.id, component]));
  validateUnique(registeredAgentIds.map(id => ({ id })), "id", "registered agent");
  const knownAgents = new Set(registeredAgentIds);
  const componentPathSet = new Set(
    components.map(component => String(component.component_path || "").replace(/\/$/, "")).filter(Boolean)
  );

  const { sortedPairs, countsByFamily } = buildComponentCandidates({ components, componentById });
  const botRelations = buildBotRelations({ bots, components, componentById, knownAgents });
  const platformRelations = buildPlatformProxyRelations({
    platformGroups,
    proxyGroups,
    proxyModules,
    componentById,
    componentPathSet,
    normalizedBots: botRelations.normalizedBots
  });

  const {
    normalizedBots, botCompositionAudit, botPairs, botComponentPairs,
    botAgentPairs, agentPairs
  } = botRelations;
  const {
    platformSummaries, proxySummaries, platformGroupAudit, proxyGroupAudit,
    platformItemPairs, proxyItemPairs, platformGroupPairs, proxyGroupPairs,
    botPlatformPairs, botProxyPairs, platformProxyPairs
  } = platformRelations;

  const sections = {
    component_pairs: sortedPairs,
    agent_pairs: agentPairs,
    bot_pairs: botPairs,
    bot_component_pairs: botComponentPairs,
    bot_agent_pairs: botAgentPairs,
    bot_platform_pairs: botPlatformPairs,
    bot_proxy_pairs: botProxyPairs,
    platform_item_pairs: platformItemPairs,
    proxy_item_pairs: proxyItemPairs,
    platform_group_pairs: platformGroupPairs,
    proxy_group_pairs: proxyGroupPairs,
    platform_proxy_pairs: platformProxyPairs
  };
  const candidateHypotheses = sortedPairs.length + agentPairs.length + botPairs.length +
    botComponentPairs.filter(item => item.status === "BOT_COMPONENT_EXTENSION_REQUIRES_CONTRACT_AND_INTEGRATION_TEST").length +
    botAgentPairs.filter(item => item.status === "BOT_AGENT_EXTENSION_REQUIRES_ROLE_CONTRACT_AND_TEST").length;
  const referenceOnlyRelations = botPlatformPairs.length + botProxyPairs.length + platformItemPairs.length +
    proxyItemPairs.length + platformGroupPairs.length + proxyGroupPairs.length + platformProxyPairs.length;
  const alreadyDeclaredRelations = botComponentPairs.filter(item => item.status === "ALREADY_IN_NATIVE_BLUEPRINT").length +
    botAgentPairs.filter(item => item.status === "ALREADY_IN_NATIVE_BLUEPRINT").length;
  const evidenceCounts = {};
  for (const pair of sortedPairs) evidenceCounts[pair.evidence_class] = (evidenceCounts[pair.evidence_class] || 0) + 1;

  return {
    schema_version: 1,
    mode: "CANDIDATE_GENERATION_ONLY_NOT_EXECUTED",
    policy: "Candidate hypotheses are distinct from reference cross-products. Platform/proxy relationships are never counted as executable combinations. All candidates require explicit contracts, tests and human review.",
    source_component_count: components.length,
    source_bot_blueprint_count: normalizedBots.length,
    registered_agent_count: knownAgents.size,
    platform_group_count: platformSummaries.length,
    proxy_group_count: proxySummaries.length,
    component_pair_count: sortedPairs.length,
    agent_pair_count: agentPairs.length,
    bot_pair_count: botPairs.length,
    bot_component_pair_count: botComponentPairs.length,
    bot_agent_pair_count: botAgentPairs.length,
    bot_platform_pair_count: botPlatformPairs.length,
    bot_proxy_pair_count: botProxyPairs.length,
    platform_proxy_pair_count: platformProxyPairs.length,
    platform_item_pair_count: platformItemPairs.length,
    proxy_item_pair_count: proxyItemPairs.length,
    platform_group_pair_count: platformGroupPairs.length,
    proxy_group_pair_count: proxyGroupPairs.length,
    platform_group_audit: platformGroupAudit,
    proxy_group_audit: proxyGroupAudit,
    blocked_platform_group_count: platformGroupAudit.filter(item => item.status.startsWith("BLOCKED_")).length,
    blocked_proxy_group_count: proxyGroupAudit.filter(item => item.status.startsWith("BLOCKED_")).length,
    total_relation_records: Object.values(sections).reduce((sum, value) => sum + value.length, 0),
    candidate_hypotheses_count: candidateHypotheses,
    reference_only_relation_count: referenceOnlyRelations,
    already_declared_relation_count: alreadyDeclaredRelations,
    component_pair_evidence_counts: Object.fromEntries(Object.entries(evidenceCounts).sort(([a],[b]) => a.localeCompare(b))),
    candidate_breakdown: {
      component_pair_hypotheses: sortedPairs.length,
      registered_agent_pair_hypotheses: agentPairs.length,
      bot_pair_hypotheses: botPairs.length,
      bot_component_extension_hypotheses: botComponentPairs.filter(item => item.status === "BOT_COMPONENT_EXTENSION_REQUIRES_CONTRACT_AND_INTEGRATION_TEST").length,
      bot_agent_extension_hypotheses: botAgentPairs.filter(item => item.status === "BOT_AGENT_EXTENSION_REQUIRES_ROLE_CONTRACT_AND_TEST").length
    },
    bot_composition_audit_count: botCompositionAudit.length,
    bot_composition_audit: botCompositionAudit,
    bot_pair_formula: normalizedBots.length + " choose 2",
    blocked_component_pair_count: sortedPairs.filter(item => item.status === "BLOCKED_DISABLED_COMPONENT").length,
    blocked_bot_pair_count: botPairs.filter(item => item.status.startsWith("BLOCKED_")).length,
    blocked_bot_component_pair_count: botComponentPairs.filter(item => item.status.startsWith("BLOCKED_")).length,
    counts_by_family: Object.fromEntries(Object.entries(countsByFamily).sort(([a], [b]) => a.localeCompare(b))),
    ...sections
  };
}

export async function loadCollisionCandidates({ rootDirectory = root } = {}) {
  const [componentText, botText, agentText, platformText, proxyText] = await Promise.all([
    readFile(resolve(rootDirectory, "CATALOG/discovered-components.json"), "utf8"),
    readFile(resolve(rootDirectory, "agents/bots/registry.json"), "utf8"),
    readFile(resolve(rootDirectory, "CATALOG/discovered-agents.json"), "utf8"),
    readFile(resolve(rootDirectory, "CATALOG/platform-registry.json"), "utf8"),
    readFile(resolve(rootDirectory, "CATALOG/proxy-types.json"), "utf8")
  ]);
  const componentCatalog = JSON.parse(componentText);
  const botRegistry = JSON.parse(botText);
  const agentCatalog = JSON.parse(agentText);
  const platformCatalog = JSON.parse(platformText);
  const proxyCatalog = JSON.parse(proxyText);
  return generateCollisionCandidates({
    components: componentCatalog.components,
    bots: botRegistry.bots,
    registeredAgentIds: agentCatalog.agents.map(agent => agent.id),
    platformGroups: platformCatalog.groups.map(group => ({
      ...group,
      modules: platformCatalog.modules.filter(item => item.group === group.id)
    })),
    proxyGroups: proxyCatalog.groups,
    proxyModules: proxyCatalog.modules
  });
}


if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await loadCollisionCandidates();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}
