import { createDomainExpertiseCapability } from "./domain_expertise/index.js";
import { ExpertRegistry } from "../expert_systems/index.js";
import { synthesizeEvidence } from "./synthesis/index.js";
import { buildExecutionPlan } from "./coordination/index.js";
import { InformationStore } from "./information_management/index.js";
import { analyzeCommunicationSignals } from "./psychological_understanding/index.js";
import { answerFromEvidence } from "./question_answering/index.js";
import { comprehendText } from "./reading_comprehension/index.js";
import { presentContent } from "./presentation/index.js";

export const CAPABILITY_IDS = Object.freeze([
  "domain-expertise","synthesis","coordination","information-management",
  "psychological-understanding","question-answering","reading-comprehension","presentation"
]);

export function createCapabilityRegistry({ expertRegistry = new ExpertRegistry(), informationStore = new InformationStore() } = {}) {
  const handlers = new Map([
    ["synthesis", input => synthesizeEvidence(input)],
    ["coordination", input => buildExecutionPlan(input)],
    ["information-management", input => {
      const operation = input?.operation;
      if (operation === "put") return informationStore.put(input.record);
      if (operation === "get") return informationStore.get(input.record);
      if (operation === "search") return informationStore.search(input.record);
      if (operation === "delete") return { deleted:informationStore.delete(input.record) };
      throw new RangeError("information-management operation must be put, get, search or delete");
    }],
    ["psychological-understanding", input => analyzeCommunicationSignals(input)],
    ["question-answering", input => answerFromEvidence(input)],
    ["reading-comprehension", input => comprehendText(input)],
    ["presentation", input => presentContent(input)]
  ]);
  handlers.set("domain-expertise", createDomainExpertiseCapability({expertRegistry}).execute);
  return Object.freeze({
    list:() => CAPABILITY_IDS.map(id => ({id,entityId:"capability:"+id,entityType:"capability",available:handlers.has(id)})),
    has:id => handlers.has(id),
    async execute(id, input = {}, context = {}) {
      const handler = handlers.get(id);
      if (!handler) return { ok:false, status:"unavailable", code:"CAPABILITY_NOT_BOUND", capability:id };
      return handler(input, context);
    }
  });
}

export { InformationStore };
