const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const PLANT_TYPES = new Set(["shooter", "producer", "sun", "wall", "exploder"]);
const PLANT_ABILITIES = new Set([
  "supports_aquatic_plants", "water_only", "requires_water", "night_only", "removes_obstacles",
  "max_targets", "armed_delay", "area_radius", "area", "target", "damage_per_second",
  "shoot_adjacent_lanes", "projectiles_per_attack", "pierces_targets", "status", "slow_factor",
  "duration", "knockback", "element", "attack", "eat_time", "growth_stages",
  "amplifies_projectiles", "damages_rolling_zombies"
]);
const ZOMBIE_ABILITIES = new Set([
  "wave_leader", "flies_over_plants", "counter", "jumps_over_first_plant", "summons",
  "summon_count", "speed_after_armor_breaks", "speed_after_newspaper_breaks"
]);
const FOOD_ACTIONS = new Set(["restore_full_hp", "freeze_lane", "eat_three_zombies", "lane_explosion", "heavy_smash"]);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function numeric(data, key, minimum, errors, path = "") {
  const value = data?.[key];
  if (typeof value !== "number" || !Number.isFinite(value) || value < minimum) {
    errors.push((path ? path + "." : "") + key + " must be a finite number >= " + minimum);
  }
}

function knownIds(values, collection, label, errors) {
  for (const id of values) {
    if (typeof id !== "string" || !Object.prototype.hasOwnProperty.call(collection, id)) {
      errors.push("Unknown " + label + " ID: " + String(id));
    }
  }
}

export function validateGameContent(kind, entityId, value, { plants = {}, zombies = {} } = {}) {
  const errors = [];
  if (!isRecord(value)) return ["Output must be a JSON object"];
  if (typeof entityId !== "string" || !SLUG.test(entityId)) errors.push("ID must be lowercase kebab-case");
  if (typeof value.name !== "string" || !value.name.trim()) errors.push("name is required");

  if (kind === "plants") {
    numeric(value, "cost", 0, errors);
    numeric(value, "hp", 1, errors);
    if (!PLANT_TYPES.has(value.type)) errors.push("Unsupported Plant type");
    const abilities = value.abilities ?? {};
    if (!isRecord(abilities)) errors.push("abilities must be an object");
    else {
      for (const key of Object.keys(abilities)) if (!PLANT_ABILITIES.has(key)) errors.push("Unsupported Plant ability: " + key);
      const stages = abilities.growth_stages ?? [];
      if (!Array.isArray(stages)) errors.push("growth_stages must be an array");
      else {
        let previous = -1;
        stages.forEach((stage, index) => {
          if (!isRecord(stage)) { errors.push("growth_stages[" + index + "] must be an object"); return; }
          const after = stage.after_seconds;
          if (typeof after !== "number" || !Number.isFinite(after) || after < 0 || after <= previous) {
            errors.push("growth stages must have increasing after_seconds");
          } else previous = after;
          numeric(stage, "sun_amount", 0, errors, "growth_stages[" + index + "]");
          numeric(stage, "production_rate", 0.0001, errors, "growth_stages[" + index + "]");
        });
      }
    }
    const food = value.plant_food ?? abilities.plant_food;
    if (typeof food === "string" && !FOOD_ACTIONS.has(food)) errors.push("Unsupported Plant Food action");
    if (food !== undefined && typeof food !== "string" && !isRecord(food)) errors.push("plant_food must be a string or object");
  } else if (kind === "zombies") {
    numeric(value, "hp", 1, errors);
    numeric(value, "speed", 0, errors);
    const armor = value.armor ?? {};
    if (!isRecord(armor)) errors.push("armor must be an object");
    else if (Object.hasOwn(armor, "hp")) numeric(armor, "hp", 0, errors, "armor");
    const abilities = value.abilities ?? {};
    if (!isRecord(abilities)) errors.push("abilities must be an object");
    else {
      for (const key of Object.keys(abilities)) if (!ZOMBIE_ABILITIES.has(key)) errors.push("Unsupported Zombie ability: " + key);
      if (abilities.summons && !Object.hasOwn(zombies, abilities.summons)) errors.push("Unknown summon Zombie ID: " + abilities.summons);
    }
  } else if (kind === "levels") {
    const available = value.available_plants;
    const waves = value.waves;
    if (!Array.isArray(available) || available.length === 0) errors.push("available_plants must be a non-empty array");
    else knownIds(available, plants, "Plant", errors);
    if (!Array.isArray(waves) || waves.length === 0) errors.push("waves must be a non-empty array");
    else {
      let hasBoss = false;
      waves.forEach((wave, index) => {
        if (!isRecord(wave)) { errors.push("waves[" + index + "] must be an object"); return; }
        if (!Array.isArray(wave.zombies) || wave.zombies.length === 0) errors.push("waves[" + index + "].zombies must be a non-empty array");
        else knownIds(wave.zombies, zombies, "Zombie", errors);
        numeric(wave, "count", 1, errors, "waves[" + index + "]");
        numeric(wave, "interval", 0.1, errors, "waves[" + index + "]");
        hasBoss ||= wave.boss === true;
      });
      if (Array.isArray(value.special_mechanics) && value.special_mechanics.includes("boss_wave") && !hasBoss) {
        errors.push("boss_wave requires a wave with boss=true");
      }
    }
    const waterLanes = value.water_lanes ?? [];
    if (!Array.isArray(waterLanes) || waterLanes.some(row => !Number.isInteger(row) || row < 0 || row > 4)) {
      errors.push("water_lanes must contain row indices 0 to 4");
    }
  } else {
    errors.push("Unsupported data kind: " + String(kind));
  }

  if (Object.hasOwn(value, "behavior_script")) {
    errors.push("Generated behavior_script paths require manual code review");
  }
  return errors;
}

export const GameContentValidator = Object.freeze({
  validate: validateGameContent,
  supportedKinds: Object.freeze(["plants", "zombies", "levels"]),
  plantTypes: Object.freeze([...PLANT_TYPES]),
  plantAbilities: Object.freeze([...PLANT_ABILITIES]),
  zombieAbilities: Object.freeze([...ZOMBIE_ABILITIES]),
  plantFoodActions: Object.freeze([...FOOD_ACTIONS])
});

export default GameContentValidator;
