import { validateGameContent, GameContentValidator } from "../../specialized_ai/game_content_validator/index.js";

function validate(kind, payload = {}) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new TypeError("payload must be an object");
  }
  const errors = validateGameContent(kind, payload.id, payload.value, {
    plants: payload.collections?.plants ?? {},
    zombies: payload.collections?.zombies ?? {}
  });
  return { valid: errors.length === 0, kind, id: payload.id ?? null, errors };
}

export const GameContentQAAgent = {
  agentInfo: {
    id:"agent:game-content-qa",
    key: "game-content-qa",
    name: "Game Content QA Agent",
    capabilities: {
      "validate-game-content": "validateGameContent",
      "validate-plant-content": "validatePlantContent",
      "validate-zombie-content": "validateZombieContent",
      "validate-level-content": "validateLevelContent",
      "list-game-content-contracts": "listContracts"
    },
    canRead: ["caller-provided-content", "caller-provided-reference-collections"],
    canDelegate: [],
    intentPatterns: {
      "validate-game-content": ["validate game content", "kiểm định dữ liệu game"],
      "validate-plant-content": ["validate plant", "kiểm tra dữ liệu cây"],
      "validate-zombie-content": ["validate zombie", "kiểm tra dữ liệu cương thi"],
      "validate-level-content": ["validate level", "kiểm tra dữ liệu màn chơi"],
      "list-game-content-contracts": ["game content contracts", "schema dữ liệu game"]
    }
  },

  validateGameContent(payload = {}) {
    return validate(payload.kind, payload);
  },
  validatePlantContent(payload = {}) {
    return validate("plants", payload);
  },
  validateZombieContent(payload = {}) {
    return validate("zombies", payload);
  },
  validateLevelContent(payload = {}) {
    return validate("levels", payload);
  },
  listContracts() {
    return {
      kinds: [...GameContentValidator.supportedKinds],
      plantTypes: [...GameContentValidator.plantTypes],
      plantAbilities: [...GameContentValidator.plantAbilities],
      zombieAbilities: [...GameContentValidator.zombieAbilities],
      plantFoodActions: [...GameContentValidator.plantFoodActions]
    };
  }
};

export default GameContentQAAgent;
