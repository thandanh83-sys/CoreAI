import {
  CROSS_CATEGORY_COLLISIONS,
  makeGroups,
  enumeratePairs,
  pairKey
} from "./candidate-generator-shared.mjs";

export function buildComponentCandidates({ components, componentById }) {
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
    const directDependencyEdges = [];
    for (const item of selected) {
      const other = selected.find(candidate => candidate.id !== item.id);
      if ((item.dependencies || []).includes(other.id)) {
        directDependencyEdges.push({from: item.id, to: other.id});
      }
    }
    const leftCapabilities = new Set(selected[0].capabilities || []);
    const sharedCapabilities = [...new Set(selected[1].capabilities || [])]
      .filter(capability => leftCapabilities.has(capability)).sort();
    const evidenceClass = directDependencyEdges.length
      ? "DIRECT_DECLARED_DEPENDENCY"
      : sharedCapabilities.length
        ? "SHARED_DECLARED_CAPABILITY"
        : "CATEGORY_OR_TYPE_HEURISTIC_ONLY";
    componentPairs.set(key, {
      id: "component-pair:" + ids.join("+"),
      component_ids: ids,
      categories: [...new Set(selected.map(item => item.category).filter(Boolean))].sort(),
      types: [...new Set(selected.map(item => item.type).filter(Boolean))].sort(),
      component_statuses: selected.map(item => ({ id: item.id, status: item.status || "UNSPECIFIED", enabled: item.enabled === true })),
      families: [family],
      evidence_class: evidenceClass,
      direct_dependency_edges: directDependencyEdges,
      shared_capabilities: sharedCapabilities,
      triage: directDependencyEdges.length
        ? "PRIORITIZE_CONTRACT_REVIEW"
        : sharedCapabilities.length
          ? "REVIEW_OVERLAP_AND_COMPLEMENT"
          : "WEAK_HEURISTIC_REQUIRES_EXPLICIT_HYPOTHESIS",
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


  const sortedPairs = [...componentPairs.values()].sort((a, b) => a.id.localeCompare(b.id));
  const countsByFamily = {};
  for (const pair of sortedPairs) {
    for (const family of pair.families) countsByFamily[family] = (countsByFamily[family] || 0) + 1;
  }
  return { sortedPairs, countsByFamily };
}
