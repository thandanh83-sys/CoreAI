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

export function generateCollisionCandidates({ components, bots, registeredAgentIds = [] } = {}) {
  asArray(components, "components");
  asArray(bots, "bots");
  asArray(registeredAgentIds, "registeredAgentIds");

  const componentById = new Map();
  for (const component of components) {
    if (!component || typeof component.id !== "string" || !component.id.trim()) {
      throw new TypeError("every component must have a non-empty id");
    }
    if (componentById.has(component.id)) throw new Error("duplicate component id: " + component.id);
    componentById.set(component.id, component);
  }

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
  for (const [type, items] of byType) {
    enumeratePairs(items, (a, b) => addPair(a, b, "same_type:" + type));
  }

  const byCategory = makeGroups(components, "category");
  for (const [category, items] of byCategory) {
    enumeratePairs(items, (a, b) => addPair(a, b, "same_category:" + category));
  }

  for (const [leftCategory, rightCategory] of CROSS_CATEGORY_COLLISIONS) {
    const left = byCategory.get(leftCategory) || [];
    const right = byCategory.get(rightCategory) || [];
    for (const a of left) for (const b of right) addPair(a, b, "cross_category:" + leftCategory + "+" + rightCategory);
  }

  const botIds = new Set();
  const normalizedBots = bots.map(bot => {
    if (!bot || typeof bot.id !== "string" || !bot.id.trim()) throw new TypeError("every bot must have a non-empty id");
    if (botIds.has(bot.id)) throw new Error("duplicate bot id: " + bot.id);
    botIds.add(bot.id);
    const composition = bot.native_composition;
    if (!composition || !Array.isArray(composition.component_ids) || !Array.isArray(composition.registered_agent_ids)) {
      throw new TypeError("bot " + bot.id + " needs native_composition component_ids and registered_agent_ids");
    }
    return { ...bot, native_composition: composition };
  });

  const knownAgents = new Set(registeredAgentIds);
  const botPairs = [];
  enumeratePairs(normalizedBots, (left, right) => {
    const componentIds = [...new Set([
      ...left.native_composition.component_ids,
      ...right.native_composition.component_ids
    ])].sort((a, b) => a.localeCompare(b));
    const agentIds = [...new Set([
      ...left.native_composition.registered_agent_ids,
      ...right.native_composition.registered_agent_ids
    ])].sort((a, b) => a.localeCompare(b));
    const missingComponents = componentIds.filter(id => !componentById.has(id));
    const missingAgents = agentIds.filter(id => !knownAgents.has(id));
    const disabled = componentIds.filter(id => componentById.has(id) && componentById.get(id).enabled !== true);
    const gaps = [...new Set([
      ...(left.native_composition.capability_gaps || []),
      ...(right.native_composition.capability_gaps || [])
    ])];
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

  const sortedPairs = [...componentPairs.values()].sort((a, b) => a.id.localeCompare(b.id));
  const countsByFamily = {};
  for (const pair of sortedPairs) {
    for (const family of pair.families) countsByFamily[family] = (countsByFamily[family] || 0) + 1;
  }

  return {
    schema_version: 1,
    mode: "CANDIDATE_GENERATION_ONLY_NOT_EXECUTED",
    policy: "Generated pairs are hypotheses, not runnable integrations. Each surviving candidate needs contracts, tests, baseline comparison and review.",
    source_component_count: components.length,
    source_bot_blueprint_count: normalizedBots.length,
    registered_agent_count: knownAgents.size,
    component_pair_count: sortedPairs.length,
    bot_pair_count: botPairs.length,
    bot_pair_formula: normalizedBots.length + " choose 2",
    blocked_component_pair_count: sortedPairs.filter(item => item.status === "BLOCKED_DISABLED_COMPONENT").length,
    blocked_bot_pair_count: botPairs.filter(item => item.status.startsWith("BLOCKED_")).length,
    counts_by_family: Object.fromEntries(Object.entries(countsByFamily).sort(([a], [b]) => a.localeCompare(b))),
    component_pairs: sortedPairs,
    bot_pairs: botPairs
  };
}

export async function loadCollisionCandidates({ rootDirectory = root } = {}) {
  const [componentText, botText, agentText] = await Promise.all([
    readFile(resolve(rootDirectory, "CATALOG/discovered-components.json"), "utf8"),
    readFile(resolve(rootDirectory, "agents/bots/registry.json"), "utf8"),
    readFile(resolve(rootDirectory, "CATALOG/discovered-agents.json"), "utf8")
  ]);
  const componentCatalog = JSON.parse(componentText);
  const botRegistry = JSON.parse(botText);
  const agentCatalog = JSON.parse(agentText);
  return generateCollisionCandidates({
    components: componentCatalog.components,
    bots: botRegistry.bots,
    registeredAgentIds: agentCatalog.agents.map(agent => agent.id)
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await loadCollisionCandidates();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}
