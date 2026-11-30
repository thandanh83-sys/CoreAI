import { VersionedStateStore } from "../versioned_state_store/index.js";

const VALID_OUTCOMES = new Set([
  "started", "drafted", "approved", "rejected", "failed", "completed"
]);
const validState = data => data !== null && typeof data === "object" && !Array.isArray(data)
  && Array.isArray(data.history)
  && data.history.every(item => item && typeof item === "object"
    && typeof item.taskId === "string"
    && typeof item.agentKey === "string"
    && VALID_OUTCOMES.has(item.outcome)
    && typeof item.recordedAt === "string");

export class BoundedTaskMemory {
  constructor({ filePath, limit = 30, clock = () => new Date() } = {}) {
    if (!Number.isInteger(limit) || limit < 1) throw new RangeError("limit must be a positive integer");
    if (typeof clock !== "function") throw new TypeError("clock must be a function");
    this.limit = limit;
    this.clock = clock;
    this.store = new VersionedStateStore({
      filePath,
      schemaVersion: 1,
      defaultData: { history: [] },
      validate: validState
    });
    this.queue = Promise.resolve();
  }

  async list() {
    await this.queue;
    const loaded = await this.store.load();
    return loaded.data.history.slice(-this.limit).map(item => ({ ...item }));
  }

  record({ taskId, agentKey, outcome, recordedAt } = {}) {
    const operation = async () => {
      if (typeof taskId !== "string" || !taskId.trim() || taskId.length > 128) {
        throw new TypeError("taskId must be a non-empty opaque identifier of at most 128 characters");
      }
      if (typeof agentKey !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(agentKey)) {
        throw new TypeError("agentKey must be a valid short identifier");
      }
      if (!VALID_OUTCOMES.has(outcome)) throw new TypeError("Unsupported task outcome");
      const timestamp = recordedAt ?? this.clock().toISOString();
      if (typeof timestamp !== "string" || Number.isNaN(Date.parse(timestamp))) {
        throw new TypeError("recordedAt must be a valid date string");
      }
      const loaded = await this.store.load();
      const history = [...loaded.data.history, { taskId, agentKey, outcome, recordedAt: timestamp }].slice(-this.limit);
      await this.store.save({ history });
      return { recorded: true, count: history.length };
    };
    const result = this.queue.then(operation);
    this.queue = result.catch(() => {});
    return result;
  }

  async clear() {
    const operation = () => this.store.save({ history: [] });
    const result = this.queue.then(operation);
    this.queue = result.catch(() => {});
    return result;
  }
}

export default BoundedTaskMemory;
