import {
  summarizePlatformGroup,
  summarizeProxyGroup,
  enumeratePairs,
  validateUnique
} from "./candidate-generator-shared.mjs";

export function buildPlatformProxyRelations({
  platformGroups,
  proxyGroups,
  proxyModules,
  componentById,
  componentPathSet,
  normalizedBots
}) {
  const platformSummaries = platformGroups.map(summarizePlatformGroup);
  const proxySummaries = proxyGroups.map(group => summarizeProxyGroup(group, proxyModules));

  const platformModulesByGroup = new Map(platformGroups.map(group => [group.id, group.modules || []]));
  const platformModules = [...platformModulesByGroup.entries()].flatMap(([group, modules]) => modules.map(module => ({ ...module, group })));
  validateUnique(platformModules, "id", "platform entry");
  validateUnique(proxyModules, "id", "proxy entry");

  const platformGroupAudit = platformSummaries.map(group => {
    const missing = group.related_component_ids.filter(id => !componentById.has(id));
    return {
      group_id: group.id,
      related_component_ids: group.related_component_ids,
      missing_component_ids: missing,
      status: missing.length ? "BLOCKED_UNKNOWN_COMPONENT_REFERENCE" : "PLATFORM_REFERENCES_VALID_REFERENCE_ONLY"
    };
  });
  const proxyGroupAudit = proxySummaries.map(group => {
    const modules = proxyModules.filter(item => item.group === group.id);
    const paths = [...new Set(modules.flatMap(item => Array.isArray(item.existing_coreai_components) ? item.existing_coreai_components : []))];
    const normalized = paths.map(path => String(path).replace(/\/$/, ""));
    const missing = paths.filter((path, index) => !componentPathSet.has(normalized[index]));
    return {
      group_id: group.id,
      related_component_paths: paths,
      missing_component_paths: missing,
      status: missing.length ? "BLOCKED_UNKNOWN_COMPONENT_PATH" : "PROXY_REFERENCES_VALID_REFERENCE_ONLY"
    };
  });

  const platformItemPairs = [];
  for (const group of platformGroups) {
    const modules = group.modules || [];
    enumeratePairs(modules, (left, right) => {
      const leftRefs = new Set(left.coreai_related_components || []);
      const rightRefs = new Set(right.coreai_related_components || []);
      const shared = [...leftRefs].filter(id => rightRefs.has(id)).sort();
      platformItemPairs.push({
        id: "platform-pair:" + group.id + ":" + [left.id, right.id].sort((a, b) => a.localeCompare(b)).join("+"),
        group_id: group.id,
        platform_ids: [left.id, right.id].sort((a, b) => a.localeCompare(b)),
        platform_kinds: [...new Set([left.platform_kind, right.platform_kind].filter(Boolean))].sort(),
        shared_component_ids: shared,
        related_component_ids: [...new Set([...leftRefs, ...rightRefs])].sort(),
        lifecycle_reviews: [left.lifecycle_review || "UNREVIEWED", right.lifecycle_review || "UNREVIEWED"],
        status: "REFERENCE_ONLY_REQUIRES_VENDOR_ADAPTER_REVIEW",
        executed: false,
        promotion_status: "NOT_EVALUATED"
      });
    });
  }

  const proxyItemPairs = [];
  for (const group of proxyGroups) {
    const modules = proxyModules.filter(item => item.group === group.id);
    enumeratePairs(modules, (left, right) => {
      const leftPaths = new Set(left.existing_coreai_components || []);
      const rightPaths = new Set(right.existing_coreai_components || []);
      const shared = [...leftPaths].filter(path => rightPaths.has(path)).sort();
      proxyItemPairs.push({
        id: "proxy-pair:" + group.id + ":" + [left.id, right.id].sort((a, b) => a.localeCompare(b)).join("+"),
        group_id: group.id,
        proxy_ids: [left.id, right.id].sort((a, b) => a.localeCompare(b)),
        risk_levels: [left.risk_level || "UNSPECIFIED", right.risk_level || "UNSPECIFIED"],
        integration_statuses: [left.integration_status || "UNCLASSIFIED", right.integration_status || "UNCLASSIFIED"],
        shared_component_paths: shared,
        related_component_paths: [...new Set([...leftPaths, ...rightPaths])].sort(),
        status: "REFERENCE_ONLY_REQUIRES_AUTHORIZED_PROXY_OR_GATEWAY_REVIEW",
        executed: false,
        promotion_status: "NOT_EVALUATED"
      });
    });
  }

  const platformGroupPairs = [];
  enumeratePairs(platformSummaries, (left, right) => platformGroupPairs.push({
    id: "platform-group-pair:" + [left.id, right.id].sort((a, b) => a.localeCompare(b)).join("+"),
    platform_group_ids: [left.id, right.id].sort((a, b) => a.localeCompare(b)),
    related_component_ids: [...new Set([...left.related_component_ids, ...right.related_component_ids])].sort(),
    status: "REFERENCE_ONLY_REQUIRES_PLATFORM_INTEROPERABILITY_REVIEW",
    executed: false,
    promotion_status: "NOT_EVALUATED"
  }));

  const proxyGroupPairs = [];
  enumeratePairs(proxySummaries, (left, right) => proxyGroupPairs.push({
    id: "proxy-group-pair:" + [left.id, right.id].sort((a, b) => a.localeCompare(b)).join("+"),
    proxy_group_ids: [left.id, right.id].sort((a, b) => a.localeCompare(b)),
    related_component_paths: [...new Set([...left.related_component_paths, ...right.related_component_paths])].sort(),
    status: "REFERENCE_ONLY_REQUIRES_PROXY_INTEROPERABILITY_REVIEW",
    executed: false,
    promotion_status: "NOT_EVALUATED"
  }));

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


  return {
    platformSummaries,
    proxySummaries,
    platformGroupAudit,
    proxyGroupAudit,
    platformItemPairs,
    proxyItemPairs,
    platformGroupPairs,
    proxyGroupPairs,
    botPlatformPairs,
    botProxyPairs,
    platformProxyPairs
  };
}
