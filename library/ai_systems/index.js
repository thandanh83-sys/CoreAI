const TYPES = Object.freeze({
  SUPERVISED_LEARNING: "supervised_learning",
  UNSUPERVISED_LEARNING: "unsupervised_learning",
  REINFORCEMENT_LEARNING: "reinforcement_learning",
  RULE_BASED: "rule_based",
  EXPERT_SYSTEM: "expert_system",
  SEARCH_OPTIMIZATION: "search_optimization",
  COMPUTER_VISION: "computer_vision",
  SPEECH_RECOGNITION: "speech_recognition",
  ANOMALY_DETECTION: "anomaly_detection",
  RECOMMENDATION: "recommendation"
});

const BUILT_INS = Object.freeze([
  { id:"naive-bayes-text-classifier", type:TYPES.SUPERVISED_LEARNING, generative:false, path:"library/machine_learning/naive_bayes_text_classifier", status:"implemented_module" },
  { id:"knn-classifier", type:TYPES.SUPERVISED_LEARNING, generative:false, path:"library/machine_learning/knn_classifier", status:"implemented_module" },
  { id:"decision-tree-classifier", type:TYPES.SUPERVISED_LEARNING, generative:false, path:"library/machine_learning/decision_tree_classifier", status:"implemented_module" },
  { id:"kmeans-clustering", type:TYPES.UNSUPERVISED_LEARNING, generative:false, path:"library/machine_learning/kmeans_clustering", status:"implemented_module" },
  { id:"collaborative-filtering-recommender", type:TYPES.RECOMMENDATION, generative:false, path:"library/machine_learning/collaborative_filtering_recommender", status:"implemented_module" },
  { id:"q-learning-agent", type:TYPES.REINFORCEMENT_LEARNING, generative:false, path:"library/machine_learning/q_learning_agent", status:"implemented_module" },
  { id:"probability-averaging-ensemble", type:TYPES.SUPERVISED_LEARNING, generative:false, path:"library/machine_learning/probability_averaging_ensemble", status:"implemented_module" }
]);

export { TYPES as NON_GENERATIVE_AI_TYPES };

export class NonGenerativeAIRegistry {
  constructor({ includeBuiltIns = true } = {}) {
    this.entries = new Map();
    if (includeBuiltIns) for (const entry of BUILT_INS) this.register(entry);
  }

  register(entry) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new TypeError("AI entry must be an object");
    const { id, type, generative = false, handler = null, path = null, status = null } = entry;
    if (typeof id !== "string" || !/^[a-z0-9][a-z0-9._-]*$/.test(id)) throw new TypeError("AI id is invalid");
    if (!Object.values(TYPES).includes(type)) throw new TypeError("AI type is not a supported non-generative category");
    if (generative !== false) throw new Error("Generative AI must be registered in the generative model/provider layer, not NonGenerativeAIRegistry");
    if (handler !== null && typeof handler !== "function" && typeof handler !== "object") throw new TypeError("AI handler must be callable or an adapter object");
    if (handler && typeof handler !== "function" && typeof handler.run !== "function") throw new TypeError("AI adapter object must implement run()");
    if (this.entries.has(id)) throw new Error("Duplicate AI system: " + id);
    const record = Object.freeze({ id, entityId:"ai_system:" + id, entityType:"ai_system", type, generative:false, path, status:status || (handler ? "runtime_registered" : "implementation_reference"), handler });
    this.entries.set(id, record);
    return record;
  }

  get(id) { return this.entries.get(id) || null; }
  list({ type = null } = {}) {
    return [...this.entries.values()].filter(item => !type || item.type === type)
      .map(({handler, ...item}) => item).sort((a,b) => a.id.localeCompare(b.id));
  }
  async run(id, input, context = {}) {
    const entry = this.entries.get(id);
    if (!entry) return { ok:false, status:"not_found", code:"AI_SYSTEM_NOT_REGISTERED", id };
    if (!entry.handler) return { ok:false, status:"unavailable", code:"AI_HANDLER_NOT_BOUND", id, implementation:entry.path };
    const run = typeof entry.handler === "function" ? entry.handler : entry.handler.run.bind(entry.handler);
    return run(input, context);
  }
}

export const nonGenerativeAIRegistry = new NonGenerativeAIRegistry();
