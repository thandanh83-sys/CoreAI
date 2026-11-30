const ROLES = [
  { key: "master", name: "Master Coordinator", domain: "task routing", capabilities: ["route_task"], expectedOutput: "selected role and task route" },
  { key: "game_designer", name: "Game Designer", domain: "gameplay architecture", capabilities: ["design_feature"], expectedOutput: "feature specification" },
  { key: "plant_designer", name: "Plant Designer", domain: "plant data and mechanics", capabilities: ["design_plant"], expectedOutput: "Plant content record" },
  { key: "zombie_designer", name: "Zombie Designer", domain: "enemy data and mechanics", capabilities: ["design_zombie"], expectedOutput: "Zombie content record" },
  { key: "level_designer", name: "Level Designer", domain: "levels, lanes and waves", capabilities: ["design_level"], expectedOutput: "Level content record" },
  { key: "skill_designer", name: "Skill Designer", domain: "skills and abilities", capabilities: ["design_skill"], expectedOutput: "skill or ability specification" },
  { key: "balance_analyst", name: "Balance Analyst", domain: "economy and combat balance", capabilities: ["analyze_balance"], expectedOutput: "balance analysis" },
  { key: "worldbuilder", name: "Worldbuilding Specialist", domain: "lore, factions and setting", capabilities: ["write_lore"], expectedOutput: "worldbuilding notes" },
  { key: "asset_director", name: "Asset Prompt Specialist", domain: "visual asset briefs", capabilities: ["create_asset_prompt"], expectedOutput: "asset brief or prompt" },
  { key: "qa_reviewer", name: "QA Reviewer", domain: "independent content review", capabilities: ["review_output"], expectedOutput: "approval decision and issues" },
  { key: "prompt_architect", name: "Prompt Architect", domain: "prompt quality and structure", capabilities: ["improve_prompt"], expectedOutput: "revised prompt contract" },
  { key: "localization", name: "Localization Specialist", domain: "game text localization", capabilities: ["translate_content"], expectedOutput: "localized text" }
];

const copy = value => JSON.parse(JSON.stringify(value));

export const GameContentRoleCatalog = Object.freeze({
  list() { return copy(ROLES); },
  get(key) {
    const role = ROLES.find(item => item.key === key);
    return role ? copy(role) : null;
  }
});

export default GameContentRoleCatalog;
