const stringSet = value => new Set(Array.isArray(value) ? value.filter(item => typeof item === "string") : []);

export function createDungeonObjectiveResolvers() {
  return Object.freeze({
    talk: ({ objective, context }) => {
      const target = objective.target;
      const questFlag = context.npcQuestFlags?.[target];
      return typeof questFlag === "string" && stringSet(context.flags).has(questFlag);
    },
    lore: ({ objective, context }) => {
      return typeof objective.target === "string" && stringSet(context.knowledge).has(objective.target);
    },
    defeat_all: ({ context }) => {
      return Number.isFinite(context.remainingEnemies) && context.remainingEnemies <= 0;
    },
    defeat: ({ objective, context }) => {
      return typeof objective.target === "string" && stringSet(context.flags).has("defeated_" + objective.target);
    },
    story: ({ context }) => context.values?.levelCompleted === true
  });
}

export default createDungeonObjectiveResolvers;
