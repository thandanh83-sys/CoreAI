import { enumeratePairs, validateUnique } from "./candidate-generator-shared.mjs";

export function buildBotRelations({ bots, components, componentById, knownAgents }) {
  const normalizedBots = bots.map(bot => {
    const composition = bot.native_composition;
    if (!composition || !Array.isArray(composition.component_ids) || !Array.isArray(composition.registered_agent_ids)) {
      throw new TypeError("bot " + bot.id + " needs native_composition component_ids and registered_agent_ids");
    }
    validateUnique(composition.component_ids.map(id => ({ id })), "id", "bot " + bot.id + " component reference");
    validateUnique(composition.registered_agent_ids.map(id => ({ id })), "id", "bot " + bot.id + " agent reference");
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

  const agentPairs = [];
  const sortedAgentIds = [...knownAgents].sort((a, b) => a.localeCompare(b));
  enumeratePairs(sortedAgentIds, (leftId, rightId) => {
    const left = componentById.get(leftId);
    const right = componentById.get(rightId);
    const missing = [leftId, rightId].filter(id => !componentById.has(id));
    const leftCapabilities = new Set(Array.isArray(left?.capabilities) ? left.capabilities : []);
    const rightCapabilities = new Set(Array.isArray(right?.capabilities) ? right.capabilities : []);
    const sharedCapabilities = [...leftCapabilities].filter(value => rightCapabilities.has(value)).sort();
    const combinedCapabilities = [...new Set([...leftCapabilities, ...rightCapabilities])].sort();
    const disabled = [left, right].filter(item => item && item.enabled !== true).map(item => item.id);
    agentPairs.push({
      id: "agent-pair:" + [leftId, rightId].sort((a, b) => a.localeCompare(b)).join("+"),
      agent_ids: [leftId, rightId].sort((a, b) => a.localeCompare(b)),
      missing_component_ids: missing,
      disabled_component_ids: disabled,
      shared_capabilities: sharedCapabilities,
      combined_capabilities: combinedCapabilities,
      status: missing.length ? "BLOCKED_UNKNOWN_AGENT_COMPONENT" : disabled.length ? "BLOCKED_DISABLED_AGENT" : "REGISTERED_AGENT_PAIR_REQUIRES_ROLE_CONTRACT_AND_INTEGRATION_TEST",
      executed: false,
      promotion_status: "NOT_EVALUATED"
    });
  });


  return {
    normalizedBots,
    botCompositionAudit,
    botPairs,
    botComponentPairs,
    botAgentPairs,
    agentPairs
  };
}
