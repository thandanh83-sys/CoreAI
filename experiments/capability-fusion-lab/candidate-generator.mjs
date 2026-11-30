import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const CROSS_CATEGORY_COLLISIONS = [
  ["adapters", "agent_systems"],
  ["agent_systems", "core_systems"],
  ["agent_systems", "data_and_model_adapters"],
  ["agent_systems", "governance"],
  ["agent_systems", "knowledge_systems"],
  ["agent_systems", "machine_learning"],
  ["agent_systems", "memory_systems"],
  ["agent_systems", "prompt_engineering"],
  ["agent_systems", "reasoning_and_decision"],
  ["agent_systems", "specialized_ai"],
  ["agent_systems", "tools_and_automation"],
  ["agent_systems", "validation_and_safety"],
  ["core_systems", "governance"],
  ["data_and_model_adapters", "governance"],
  ["data_and_model_adapters", "validation_and_safety"],
  ["input_processing", "knowledge_systems"],
  ["input_processing", "machine_learning"],
  ["knowledge_systems", "memory_systems"],
  ["knowledge_systems", "validation_and_safety"],
  ["machine_learning", "reasoning_and_decision"],
  ["memory_systems", "core_systems"],
  ["memory_systems", "governance"],
  ["prompt_engineering", "validation_and_safety"],
  ["reasoning_and_decision", "validation_and_safety"],
  ["specialized_ai", "knowledge_systems"],
  ["tools_and_automation", "governance"]
];

function asArray(value, label) {
  if (!Array.isArray(value)) throw new TypeError(label + " must be an array");
  return value;
}

function pairKey(a, b) {
  return [a, b].sort((left, right) => left.localeCompare(right)).join("::");
}

function makeGroups(items, key) {
  const groups = new Map();
  for (const item of items) {
    const value = item?.[key];
    if (typeof value !== "string" || !value.trim()) continue;
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(item);
  }
  return groups;
}

function enumeratePairs(items, callback) {
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) callback(items[i], items[j]);
  }
}

function validateUnique(items, key, label) {
  const seen = new Set();
  for (const item of items) {
    if (!item || typeof item[key] !== "string" || !item[key].trim()) {
      throw new TypeError("every " + label + " must have a non-empty " + key);
    }
    if (seen.has(item[key])) throw new Error("duplicate " + label + " " + key + ": " + item[key]);
    seen.add(item[key]);
  }
}

function summarizePlatformGroup(group) {
  const modules = Array.isArray(group.modules) ? group.modules : [];
  return {
    id: group.id,
    title: group.title || group.id,
    platform_kind: group.platform_kind || null,
    platform_count: Number.isInteger(group.platform_count) ? group.platform_count : modules.length,
    related_component_ids: [...new Set(modules.flatMap(item => Array.isArray(item.coreai_related_components) ? item.coreai_related_components : []))].sort(),
    lifecycle_review_counts: modules.reduce((counts, item) => {
      const status = item.lifecycle_review || "UNREVIEWED";
      counts[status] = (counts[status] || 0) + 1;
      return counts;
    }, {})
  };
}

function summarizeProxyGroup(group, proxyModules) {
  const modules = proxyModules.filter(item => item.group === group.id);
  return {
    id: group.id,
    title: group.title || group.id,
    module_count: Number.isInteger(group.module_count) ? group.module_count : modules.length,
    integration_status_counts: modules.reduce((counts, item) => {
      const status = item.integration_status || "UNCLASSIFIED";
      counts[status] = (counts[status] || 0) + 1;
      return counts;
    }, {}),
    related_component_paths: [...new Set(modules.flatMap(item => Array.isArray(item.existing_coreai_components) ? item.existing_coreai_components : []))].sort()
  };
}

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
  const knownAgents = new Set(registeredAgentIds);
  const componentPairs = new Map();

  const addPair = (left, right, family) => {
    if (left.id === right.id) return;
    const ids = [left.id, right.id].sort((a, b) => a.localeCompare(b));
    const key = pairKey(ids[0], ids[1]);
    const existing = componentPairs.get(key);
    if (existing) {
      if (!existing.families.includes(family)) existing.families.push(family);
      return;
    }
    const selected = ids.map(id => componentById.get(id));
    const disabled = selected.filter(item => item.enabled !== true).map(item => item.id);
    componentPairs.set(key, {
      id: "component-pair:" + ids.join("+"),
      component_ids: ids,
      categories: [...new Set(selected.map(item => item.category).filter(Boolean))].sort(),
      types: [...new Set(selected.map(item => item.type).filter(Boolean))].sort(),
      component_statuses: selected.map(item => ({ id: item.id, status: item.status || "UNSPECIFIED", enabled: item.enabled === true })),
      families: [family],
      status: disabled.length ? "BLOCKED_DISABLED_COMPONENT" : "REQUIRES_CONTRACT_AND_INTEGRATION_TEST",
      disabled_component_ids: disabled,
      executed: false,
      promotion_status: "NOT_EVALUATED"
    });
  };

  const byType = makeGroups(components, "type");
  for (const [type, items] of byType) enumeratePairs(items, (a, b) => addPair(a, b, "same_type:" + type));

  const byCategory = makeGroups(components, "category");
  for (const [category, items] of byCategory) enumeratePairs(items, (a, b) => addPair(a, b, "same_category:" + category));

  for (const [leftCategory, rightCategory] of CROSS_CATEGORY_COLLISIONS) {
    const left = byCategory.get(leftCategory) || [];
    const right = byCategory.get(rightCategory) || [];
    for (const a of left) for (const b of right) addPair(a, b, "cross_category:" + leftCategory + "+" + rightCategory);
  }

  const normalizedBots = bots.map(bot => {
    const composition = bot.native_composition;
    if (!composition || !Array.isArray(composition.component_ids) || !Array.isArray(composition.registered_agent_ids)) {
      throw new TypeError("bot " + bot.id + " needs native_composition component_ids and registered_agent_ids");
    }
    return { ...bot, native_composition: composition };
  });

  const botCompositionAudit = normalizedBots.map(bot => {
    const componentIds = bot.native_composition.component_ids;
    const agentIds = bot.native_composition.registered_agent_ids;
    const missingComponents = componentIds.filter(id => !componentById.has(id));
    const missingAgents = agentIds.filter(id => !knownAgents.has(id));
    const disabledComponents = componentIds.filter(id => componentById.has(id) && componentById.get(id).enabled !== true);
    const status = missingComponents.length || missingAgents.length
      ? "BLOCKED_UNKNOWN_NATIVE_REFERENCE"
      : disabledComponents.length
        ? "BLOCKED_DISABLED_COMPONENT"
        : "NATIVE_BLUEPRINT_REFERENCES_VALID_NO_RUNTIME";
    return {
      bot_id: bot.id,
      component_reference_count: componentIds.length,
      registered_agent_reference_count: agentIds.length,
      missing_component_ids: missingComponents,
      missing_agent_ids: missingAgents,
      disabled_component_ids: disabledComponents,
      status
    };
  });

  const botPairs = [];
  enumeratePairs(normalizedBots, (left, right) => {
    const componentIds = [...new Set([...left.native_composition.component_ids, ...right.native_composition.component_ids])].sort((a, b) => a.localeCompare(b));
    const agentIds = [...new Set([...left.native_composition.registered_agent_ids, ...right.native_composition.registered_agent_ids])].sort((a, b) => a.localeCompare(b));
    const missingComponents = componentIds.filter(id => !componentById.has(id));
    const missingAgents = agentIds.filter(id => !knownAgents.has(id));
    const disabled = componentIds.filter(id => componentById.has(id) && componentById.get(id).enabled !== true);
    const gaps = [...new Set([...(left.native_composition.capability_gaps || []), ...(right.native_composition.capability_gaps || [])])];
    const status = missingComponents.length || missingAgents.length
      ? "BLOCKED_UNKNOWN_NATIVE_REFERENCE"
      : disabled.length
        ? "BLOCKED_DISABLED_COMPONENT"
        : "BLUEPRINT_PAIR_REQUIRES_BOT_CONTRACT_AND_INTEGRATION_TEST";
    botPairs.push({
      id: "bot-pair:" + [left.id, right.id].sort((a, b) => a.localeCompare(b)).join("+"),
      bot_ids: [left.id, right.id].sort((a, b) => a.localeCompare(b)),
      component_ids: componentIds,
      registered_agent_ids: agentIds,
      missing_component_ids: missingComponents,
      missing_agent_ids: missingAgents,
      disabled_component_ids: disabled,
      capability_gaps: gaps,
      status,
      executed: false,
      promotion_status: "NOT_EVALUATED"
    });
  });

  const botComponentPairs = [];
  for (const bot of normalizedBots) {
    const ownedIds = new Set(bot.native_composition.component_ids);
    for (const component of components) {
      const alreadyIncluded = ownedIds.has(component.id);
      const enabled = component.enabled === true;
      botComponentPairs.push({
        id: "bot-component:" + bot.id + "+" + component.id,
        bot_id: bot.id,
        component_id: component.id,
        component_type: component.type || null,
        component_category: component.category || null,
        relation: alreadyIncluded ? "ALREADY_IN_NATIVE_BLUEPRINT" : "POTENTIAL_EXTENSION",
        status: !enabled
          ? "BLOCKED_DISABLED_COMPONENT"
          : alreadyIncluded
            ? "ALREADY_IN_NATIVE_BLUEPRINT"
            : "BOT_COMPONENT_EXTENSION_REQUIRES_CONTRACT_AND_INTEGRATION_TEST",
        executed: false,
        promotion_status: "NOT_EVALUATED"
      });
    }
  }

  const botAgentPairs = [];
  for (const bot of normalizedBots) {
    const ownedIds = new Set(bot.native_composition.registered_agent_ids);
    for (const agentId of [...knownAgents].sort((a, b) => a.localeCompare(b))) {
      const included = ownedIds.has(agentId);
      botAgentPairs.push({
        id: "bot-agent:" + bot.id + "+" + agentId,
        bot_id: bot.id,
        registered_agent_id: agentId,
        relation: included ? "ALREADY_IN_NATIVE_BLUEPRINT" : "POTENTIAL_EXTENSION",
        status: included ? "ALREADY_IN_NATIVE_BLUEPRINT" : "BOT_AGENT_EXTENSION_REQUIRES_ROLE_CONTRACT_AND_TEST",
        executed: false,
        promotion_status: "NOT_EVALUATED"
      });
    }
  }

  const platformSummaries = platformGroups.map(summarizePlatformGroup);
  const proxySummaries = proxyGroups.map(group => summarizeProxyGroup(group, proxyModules));
  const botPlatformPairs = [];
  const botProxyPairs = [];
  for (const bot of normalizedBots) {
    for (const group of platformSummaries) {
      botPlatformPairs.push({
        id: "bot-platform:" + bot.id + "+" + group.id,
        bot_id: bot.id,
        platform_group: group,
        status: "REFERENCE_ONLY_REQUIRES_NATIVE_PLATFORM_ADAPTER",
        executed: false,
        promotion_status: "NOT_EVALUATED"
      });
    }
    for (const group of proxySummaries) {
      botProxyPairs.push({
        id: "bot-proxy:" + bot.id + "+" + group.id,
        bot_id: bot.id,
        proxy_group: group,
        status: "REFERENCE_ONLY_REQUIRES_AUTHORIZED_PROXY_OR_GATEWAY_ADAPTER",
        executed: false,
        promotion_status: "NOT_EVALUATED"
      });
    }
  }

  const platformProxyPairs = [];
  for (const platform of platformSummaries) for (const proxy of proxySummaries) {
    platformProxyPairs.push({
      id: "platform-proxy:" + platform.id + "+" + proxy.id,
      platform_group_id: platform.id,
      proxy_group_id: proxy.id,
      related_component_ids: platform.related_component_ids,
      related_proxy_component_paths: proxy.related_component_paths,
      status: "REFERENCE_ONLY_REQUIRES_VENDOR_AND_TRANSPORT_ADAPTERS",
      executed: false,
      promotion_status: "NOT_EVALUATED"
    });
  }

  const sortedPairs = [...componentPairs.values()].sort((a, b) => a.id.localeCompare(b.id));
  const countsByFamily = {};
  for (const pair of sortedPairs) for (const family of pair.families) countsByFamily[family] = (countsByFamily[family] || 0) + 1;

  const sections = {
    component_pairs: sortedPairs,
    bot_pairs: botPairs,
    bot_component_pairs: botComponentPairs,
    bot_agent_pairs: botAgentPairs,
    bot_platform_pairs: botPlatformPairs,
    bot_proxy_pairs: botProxyPairs,
    platform_proxy_pairs: platformProxyPairs
  };

  return {
    schema_version: 1,
    mode: "CANDIDATE_GENERATION_ONLY_NOT_EXECUTED",
    policy: "Candidates are hypotheses, not runnable integrations. Platform/proxy group entries are reference taxonomies, never active adapter declarations.",
    source_component_count: components.length,
    source_bot_blueprint_count: normalizedBots.length,
    registered_agent_count: knownAgents.size,
    platform_group_count: platformSummaries.length,
    proxy_group_count: proxySummaries.length,
    component_pair_count: sortedPairs.length,
    bot_pair_count: botPairs.length,
    bot_component_pair_count: botComponentPairs.length,
    bot_agent_pair_count: botAgentPairs.length,
    bot_platform_pair_count: botPlatformPairs.length,
    bot_proxy_pair_count: botProxyPairs.length,
    platform_proxy_pair_count: platformProxyPairs.length,
    total_candidate_records: Object.values(sections).reduce((sum, value) => sum + value.length, 0),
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
