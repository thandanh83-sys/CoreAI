const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);

function normalizeError(error) {
  return error instanceof Error ? error.message : String(error);
}

export class DiagnosticRunner {
  constructor({ clock = () => Date.now() } = {}) {
    if (typeof clock !== "function") throw new TypeError("clock must be a function");
    this.clock = clock;
    this.checks = new Map();
  }

  register({ id, run, critical = false, tags = [] } = {}) {
    if (typeof id !== "string" || !/^[a-z][a-z0-9._-]*$/.test(id)) {
      throw new TypeError("check id must be a stable lowercase identifier");
    }
    if (typeof run !== "function") throw new TypeError("check run must be a function");
    if (typeof critical !== "boolean") throw new TypeError("critical must be a boolean");
    if (!Array.isArray(tags) || tags.some(tag => typeof tag !== "string")) {
      throw new TypeError("tags must be an array of strings");
    }
    if (this.checks.has(id)) throw new Error("duplicate diagnostic check: " + id);

    const check = Object.freeze({ id, run, critical, tags: [...tags] });
    this.checks.set(id, check);
    return () => this.unregister(id);
  }

  unregister(id) {
    return this.checks.delete(id);
  }

  list() {
    return [...this.checks.values()].map(({ id, critical, tags }) => ({
      id, critical, tags: [...tags]
    }));
  }

  _now() {
    const value = Number(this.clock());
    return Number.isFinite(value) ? value : Date.now();
  }

  /**
   * Runs checks in registration order. An aborted signal skips checks that
   * have not started; an active check must observe the supplied signal itself
   * if it needs to stop while running.
   */
  async run({ context = {}, signal = null, stopOnCriticalFailure = false } = {}) {
    if (!isRecord(context)) throw new TypeError("context must be an object");
    if (signal !== null && typeof signal.aborted !== "boolean") {
      throw new TypeError("signal must expose an aborted boolean");
    }
    if (typeof stopOnCriticalFailure !== "boolean") {
      throw new TypeError("stopOnCriticalFailure must be a boolean");
    }

    const startedAt = this._now();
    const checks = [];
    let criticalFailure = false;

    for (const check of this.checks.values()) {
      if (signal?.aborted) {
        checks.push({ id: check.id, status: "skipped", critical: check.critical, reason: "aborted" });
        continue;
      }
      if (criticalFailure && stopOnCriticalFailure) {
        checks.push({ id: check.id, status: "skipped", critical: check.critical, reason: "critical-check-failed" });
        continue;
      }

      const checkStartedAt = this._now();
      try {
        const result = await check.run({ context, signal });
        const failed = result === false || (isRecord(result) && result.ok === false);
        const record = {
          id: check.id,
          status: failed ? "failed" : "passed",
          critical: check.critical,
          durationMs: Math.max(0, this._now() - checkStartedAt),
          result: result === undefined ? null : result
        };
        checks.push(record);
        if (failed && check.critical) criticalFailure = true;
      } catch (error) {
        checks.push({
          id: check.id,
          status: "failed",
          critical: check.critical,
          durationMs: Math.max(0, this._now() - checkStartedAt),
          error: normalizeError(error)
        });
        if (check.critical) criticalFailure = true;
      }
    }

    const finishedAt = this._now();
    const summary = {
      total: checks.length,
      passed: checks.filter(check => check.status === "passed").length,
      failed: checks.filter(check => check.status === "failed").length,
      skipped: checks.filter(check => check.status === "skipped").length,
      criticalFailures: checks.filter(check => check.status === "failed" && check.critical).length
    };

    return {
      status: summary.failed > 0 ? "failed" : summary.skipped > 0 ? "incomplete" : "passed",
      startedAt,
      finishedAt,
      durationMs: Math.max(0, finishedAt - startedAt),
      summary,
      checks
    };
  }
}

export default DiagnosticRunner;