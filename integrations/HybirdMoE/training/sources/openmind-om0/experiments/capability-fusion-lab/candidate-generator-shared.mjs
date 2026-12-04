export const CROSS_CATEGORY_COLLISIONS = [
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

export function asArray(value, label) {
  if (!Array.isArray(value)) throw new TypeError(label + " must be an array");
  return value;
}

export function pairKey(a, b) {
  return [a, b].sort((left, right) => left.localeCompare(right)).join("::");
}

export function makeGroups(items, key) {
  const groups = new Map();
  for (const item of items) {
    const value = item?.[key];
    if (typeof value !== "string" || !value.trim()) continue;
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(item);
  }
  return groups;
}

export function enumeratePairs(items, callback) {
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) callback(items[i], items[j]);
  }
}

export function validateUnique(items, key, label) {
  const seen = new Set();
  for (const item of items) {
    if (!item || typeof item[key] !== "string" || !item[key].trim()) {
      throw new TypeError("every " + label + " must have a non-empty " + key);
    }
    if (seen.has(item[key])) throw new Error("duplicate " + label + " " + key + ": " + item[key]);
    seen.add(item[key]);
  }
}

export function summarizePlatformGroup(group) {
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

export function summarizeProxyGroup(group, proxyModules) {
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
