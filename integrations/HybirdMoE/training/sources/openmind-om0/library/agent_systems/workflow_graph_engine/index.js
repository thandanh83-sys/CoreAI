function makeAbortError(reason) {
  const error = new Error(reason ? String(reason) : "Workflow was cancelled");
  error.name = "AbortError";
  return error;
}

function makeTimeoutError(nodeId, timeoutMs) {
  const error = new Error(`Node "${nodeId}" exceeded its ${timeoutMs}ms timeout`);
  error.name = "TimeoutError";
  return error;
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function validateNonNegativeInteger(value, name) {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative integer`);
  }
}

function waitForRetry(milliseconds, signal) {
  if (milliseconds === 0) return Promise.resolve();
  if (signal?.aborted) return Promise.reject(makeAbortError(signal.reason));
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, milliseconds);
    const onAbort = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      reject(makeAbortError(signal.reason));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Provider-independent DAG workflow scheduler.
 *
 * Nodes are local functions. Dependencies form a directed acyclic graph;
 * independent nodes can run concurrently, while dependent nodes wait for all
 * declared predecessors. This is a deterministic task scheduler, not an LLM
 * planner and not a remote-agent runtime.
 */
export class WorkflowGraphEngine {
  constructor({ nodes = [], maxConcurrency = 4, timeoutMs = 0 } = {}) {
    if (!Array.isArray(nodes)) throw new TypeError("nodes must be an array");
    if (!Number.isInteger(maxConcurrency) || maxConcurrency < 1) {
      throw new RangeError("maxConcurrency must be a positive integer");
    }
    validateNonNegativeInteger(timeoutMs, "timeoutMs");

    this.maxConcurrency = maxConcurrency;
    this.timeoutMs = timeoutMs;
    this.nodes = nodes.map((node, index) => this.normalizeNode(node, index));
    this.nodeById = new Map();

    for (const node of this.nodes) {
      if (this.nodeById.has(node.id)) {
        throw new Error(`Duplicate workflow node id: ${node.id}`);
      }
      this.nodeById.set(node.id, node);
    }

    for (const node of this.nodes) {
      for (const dependency of node.dependsOn) {
        if (!this.nodeById.has(dependency)) {
          throw new Error(`Node "${node.id}" depends on unknown node "${dependency}"`);
        }
        if (dependency === node.id) {
          throw new Error(`Node "${node.id}" cannot depend on itself`);
        }
      }
    }

    this.validateAcyclic();
  }

  normalizeNode(node, index) {
    if (!node || typeof node !== "object" || Array.isArray(node)) {
      throw new TypeError(`nodes[${index}] must be an object`);
    }
    if (typeof node.id !== "string" || !node.id.trim()) {
      throw new TypeError(`nodes[${index}].id must be a non-empty string`);
    }
    if (typeof node.run !== "function") {
      throw new TypeError(`Node "${node.id}" must provide run()`);
    }
    const dependsOn = node.dependsOn ?? [];
    if (!Array.isArray(dependsOn) || !dependsOn.every(x => typeof x === "string" && x.trim())) {
      throw new TypeError(`Node "${node.id}".dependsOn must be an array of non-empty IDs`);
    }
    if (new Set(dependsOn).size !== dependsOn.length) {
      throw new Error(`Node "${node.id}" contains duplicate dependencies`);
    }
    const retries = node.retries ?? 0;
    const timeoutMs = node.timeoutMs ?? this.timeoutMs;
    validateNonNegativeInteger(retries, `Node "${node.id}".retries`);
    validateNonNegativeInteger(timeoutMs, `Node "${node.id}".timeoutMs`);
    if (node.when !== undefined && typeof node.when !== "function") {
      throw new TypeError(`Node "${node.id}".when must be a function`);
    }
    if (node.runOnFailedDependencies !== undefined && typeof node.runOnFailedDependencies !== "boolean") {
      throw new TypeError(`Node "${node.id}".runOnFailedDependencies must be boolean`);
    }
    return {
      id: node.id.trim(),
      run: node.run,
      dependsOn: [...dependsOn],
      when: node.when,
      retries,
      timeoutMs,
      runOnFailedDependencies: node.runOnFailedDependencies ?? false
    };
  }

  validateAcyclic() {
    const visiting = new Set();
    const visited = new Set();
    const visit = id => {
      if (visiting.has(id)) throw new Error(`Workflow dependency cycle detected at "${id}"`);
      if (visited.has(id)) return;
      visiting.add(id);
      for (const dependency of this.nodeById.get(id).dependsOn) visit(dependency);
      visiting.delete(id);
      visited.add(id);
    };
    for (const node of this.nodes) visit(node.id);
  }

  async run(input, {
    context = {},
    signal = null,
    stopOnError = true,
    retryDelayMs = 0
  } = {}) {
    if (!context || typeof context !== "object" || Array.isArray(context)) {
      throw new TypeError("context must be an object");
    }
    if (signal !== null && (
      typeof signal.aborted !== "boolean" ||
      typeof signal.addEventListener !== "function" ||
      typeof signal.removeEventListener !== "function"
    )) {
      throw new TypeError("signal must be an AbortSignal");
    }
    if (typeof stopOnError !== "boolean") throw new TypeError("stopOnError must be boolean");
    validateNonNegativeInteger(retryDelayMs, "retryDelayMs");

    const records = new Map(this.nodes.map(node => [node.id, {
      id: node.id,
      status: "pending",
      attempts: 0,
      output: undefined,
      error: null,
      skipReason: null
    }]));
    const active = new Map();
    let haltScheduling = false;

    const outputSnapshot = () => {
      const result = {};
      for (const node of this.nodes) {
        const record = records.get(node.id);
        if (record.status === "succeeded") result[node.id] = record.output;
      }
      return result;
    };

    const dependencySnapshot = node => {
      const result = {};
      for (const dependency of node.dependsOn) {
        const record = records.get(dependency);
        result[dependency] = {
          status: record.status,
          ...(record.status === "succeeded" ? { output: record.output } : {}),
          ...(record.error ? { error: record.error } : {})
        };
      }
      return result;
    };

    const executeNode = async node => {
      const record = records.get(node.id);
      record.status = "running";
      const dependencies = dependencySnapshot(node);

      for (let attempt = 1; attempt <= node.retries + 1; attempt += 1) {
        if (signal?.aborted) {
          record.status = "cancelled";
          record.error = errorMessage(makeAbortError(signal.reason));
          return;
        }
        record.attempts = attempt;

        const controller = new AbortController();
        let timer = null;
        let timeoutTriggered = false;
        let abortListener = null;
        const abortPromise = new Promise((_, reject) => {
          abortListener = () => {
            controller.abort(signal?.reason);
            reject(makeAbortError(signal?.reason));
          };
          if (signal?.aborted) abortListener();
          else signal?.addEventListener("abort", abortListener, { once: true });
        });

        const operation = Promise.resolve().then(() => node.run({
          nodeId: node.id,
          input,
          context: { ...context },
          dependencies,
          results: outputSnapshot(),
          attempt,
          signal: controller.signal
        }));

        const races = [operation, abortPromise];
        if (node.timeoutMs > 0) {
          races.push(new Promise((_, reject) => {
            timer = setTimeout(() => {
              timeoutTriggered = true;
              controller.abort("timeout");
              reject(makeTimeoutError(node.id, node.timeoutMs));
            }, node.timeoutMs);
          }));
        }

        try {
          record.output = await Promise.race(races);
          record.status = "succeeded";
          record.error = null;
          return;
        } catch (error) {
          if (signal?.aborted || (error?.name === "AbortError" && !timeoutTriggered)) {
            record.status = "cancelled";
            record.error = errorMessage(error);
            return;
          }
          record.error = errorMessage(error);
          if (attempt > node.retries) {
            record.status = "failed";
            return;
          }
        } finally {
          if (timer !== null) clearTimeout(timer);
          signal?.removeEventListener("abort", abortListener);
        }

        try {
          await waitForRetry(retryDelayMs, signal);
        } catch (error) {
          record.status = "cancelled";
          record.error = errorMessage(error);
          return;
        }
      }
    };

    while (true) {
      if (signal?.aborted) haltScheduling = true;

      if (!haltScheduling) {
        for (const node of this.nodes) {
          if (active.size >= this.maxConcurrency) break;
          const record = records.get(node.id);
          if (record.status !== "pending") continue;

          const dependencyRecords = node.dependsOn.map(id => records.get(id));
          if (dependencyRecords.some(item => item.status === "pending" || item.status === "running")) {
            continue;
          }

          const hasSkippedDependency = dependencyRecords.some(item =>
            item.status === "skipped" || item.status === "cancelled"
          );
          const hasFailedDependency = dependencyRecords.some(item => item.status === "failed");
          if (hasSkippedDependency || (hasFailedDependency && !node.runOnFailedDependencies)) {
            record.status = "skipped";
            record.skipReason = hasSkippedDependency ? "dependency-not-run" : "dependency-failed";
            continue;
          }

          if (node.when) {
            try {
              const shouldRun = node.when({
                input,
                context: { ...context },
                dependencies: dependencySnapshot(node),
                results: outputSnapshot()
              });
              if (shouldRun !== true) {
                record.status = "skipped";
                record.skipReason = "condition-not-met";
                continue;
              }
            } catch (error) {
              record.status = "failed";
              record.error = errorMessage(error);
              if (stopOnError) haltScheduling = true;
              continue;
            }
          }

          const task = executeNode(node).then(() => node.id);
          active.set(node.id, task);
        }
      }

      if (active.size === 0) {
        const pending = this.nodes.filter(node => records.get(node.id).status === "pending");
        if (pending.length === 0) break;
        for (const node of pending) {
          const record = records.get(node.id);
          record.status = signal?.aborted ? "cancelled" : "skipped";
          record.skipReason = signal?.aborted ? "workflow-cancelled" : "scheduler-stopped";
        }
        break;
      }

      const finishedId = await Promise.race(active.values());
      active.delete(finishedId);
      const finished = records.get(finishedId);
      if (finished.status === "failed" && stopOnError) haltScheduling = true;
      if (finished.status === "cancelled") haltScheduling = true;
    }

    const nodes = this.nodes.map(node => {
      const record = records.get(node.id);
      return {
        id: record.id,
        status: record.status,
        attempts: record.attempts,
        ...(record.status === "succeeded" ? { output: record.output } : {}),
        ...(record.error ? { error: record.error } : {}),
        ...(record.skipReason ? { skipReason: record.skipReason } : {})
      };
    });
    const failed = nodes.some(node => node.status === "failed");
    const cancelled = signal?.aborted || nodes.some(node => node.status === "cancelled");
    return {
      status: cancelled ? "cancelled" : failed ? "failed" : "completed",
      results: outputSnapshot(),
      nodes,
      completedNodes: nodes.filter(node => node.status === "succeeded").length,
      failedNodes: nodes.filter(node => node.status === "failed").length,
      skippedNodes: nodes.filter(node => node.status === "skipped").length
    };
  }
}

export default WorkflowGraphEngine;
