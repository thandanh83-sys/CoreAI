function abortError() {
  const error = new Error("Sequence was cancelled");
  error.name = "AbortError";
  return error;
}

function wait(milliseconds, signal) {
  if (milliseconds <= 0) return Promise.resolve();
  if (signal?.aborted) return Promise.reject(abortError());
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, milliseconds);
    const onAbort = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      reject(abortError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export class SequenceScheduler {
  constructor() {
    this.runId = 0;
    this.controller = null;
    this.running = false;
  }

  cancel(reason = "cancelled") {
    if (!this.controller || !this.running) return false;
    this.runId += 1;
    this.controller.abort(reason);
    return true;
  }

  async run(steps, { signal = null, delayBetweenMs = 0, shouldContinue = () => true, onStep = null } = {}) {
    if (!Array.isArray(steps)) throw new TypeError("steps must be an array");
    if (!Number.isFinite(delayBetweenMs) || delayBetweenMs < 0) throw new RangeError("delayBetweenMs must be non-negative");
    if (typeof shouldContinue !== "function") throw new TypeError("shouldContinue must be a function");
    if (onStep !== null && typeof onStep !== "function") throw new TypeError("onStep must be a function");
    if (this.running) throw new Error("A sequence is already running");

    const localController = new AbortController();
    const token = ++this.runId;
    this.controller = localController;
    this.running = true;
    const relayAbort = () => localController.abort(signal.reason);
    if (signal?.aborted) relayAbort();
    else signal?.addEventListener("abort", relayAbort, { once: true });

    const results = [];
    try {
      for (let index = 0; index < steps.length; index += 1) {
        if (localController.signal.aborted || token !== this.runId || !shouldContinue({ index, completedSteps: results.length })) {
          return { status: "cancelled", completedSteps: results.length, results };
        }
        const step = steps[index];
        const execute = typeof step === "function" ? step : step?.run;
        if (typeof execute !== "function") throw new TypeError("Each step must be a function or an object with run()");
        const result = await execute({ index, signal: localController.signal });
        results.push(result);
        if (onStep) onStep({ index, result, completedSteps: results.length });
        if (index < steps.length - 1) await wait(delayBetweenMs, localController.signal);
      }
      return { status: "completed", completedSteps: results.length, results };
    } catch (error) {
      if (localController.signal.aborted || error?.name === "AbortError" || token !== this.runId) {
        return { status: "cancelled", completedSteps: results.length, results };
      }
      throw error;
    } finally {
      signal?.removeEventListener("abort", relayAbort);
      if (this.controller === localController) {
        this.running = false;
        this.controller = null;
      }
    }
  }
}

export default SequenceScheduler;
