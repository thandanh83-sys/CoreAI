const SUPPORTED_TASKS = new Set([
  "text-classification",
  "zero-shot-classification",
  "text-generation",
  "text2text-generation",
  "summarization",
  "translation",
  "token-classification",
  "question-answering",
  "image-classification",
  "image-segmentation",
  "object-detection",
  "automatic-speech-recognition",
  "text-to-audio",
  "feature-extraction"
]);

/**
 * Optional adapter for an externally installed Transformers.js runtime.
 * OpenMind never downloads a model or imports the provider package implicitly.
 */
export class TransformersJSPipelineAdapter {
  constructor({ task, model, pipelineFactory, pipelineOptions = {} } = {}) {
    if (!SUPPORTED_TASKS.has(task)) throw new RangeError("task is not in the supported Transformers.js task list");
    if (typeof model !== "string" || !model.trim()) throw new TypeError("model must be a non-empty model identifier");
    if (typeof pipelineFactory !== "function") throw new TypeError("pipelineFactory must be supplied by the host");
    if (!pipelineOptions || typeof pipelineOptions !== "object" || Array.isArray(pipelineOptions)) {
      throw new TypeError("pipelineOptions must be an object");
    }
    this.task = task;
    this.model = model.trim();
    this.pipelineFactory = pipelineFactory;
    this.pipelineOptions = { ...pipelineOptions };
    this.pipelinePromise = null;
  }

  async _getPipeline() {
    if (!this.pipelinePromise) {
      this.pipelinePromise = Promise.resolve()
        .then(() => this.pipelineFactory(this.task, this.model, { ...this.pipelineOptions }))
        .then(pipeline => {
          if (typeof pipeline !== "function") throw new TypeError("pipelineFactory must resolve to a callable pipeline");
          return pipeline;
        })
        .catch(error => {
          this.pipelinePromise = null;
          throw error;
        });
    }
    return this.pipelinePromise;
  }

  async run(input, options = {}) {
    if (input === undefined || input === null) throw new TypeError("input is required");
    if (!options || typeof options !== "object" || Array.isArray(options)) {
      throw new TypeError("pipeline options must be an object");
    }
    const pipeline = await this._getPipeline();
    return pipeline(input, { ...options });
  }

  async dispose() {
    if (!this.pipelinePromise) return;
    const pipeline = await this.pipelinePromise;
    if (typeof pipeline.dispose === "function") await pipeline.dispose();
    this.pipelinePromise = null;
  }

  info() {
    return { task: this.task, model: this.model, initialized: Boolean(this.pipelinePromise) };
  }
}

export default TransformersJSPipelineAdapter;
