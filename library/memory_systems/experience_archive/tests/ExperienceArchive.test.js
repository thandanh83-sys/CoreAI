import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {ExperienceArchive} from "../index.js";

async function fixture(options = {}) {
  const root = await mkdtemp(join(tmpdir(), "coreai-experience-"));
  const archive = new ExperienceArchive({
    filePath: join(root, "experiences.json"),
    clock: () => new Date("2026-11-29T10:00:00.000Z"),
    ...options
  });
  return {root, archive, cleanup: () => rm(root, {recursive: true, force: true})};
}

const baseRecord = (overrides = {}) => ({
  runId: "run-1",
  taskId: "task-1",
  scopeId: "tenant-a",
  intent: "research-topic",
  status: "completed",
  playbook: {id: "research-v1", version: "1.0.0"},
  steps: [
    {id: "retrieve", capability: "retrieve-notes", status: "succeeded", attempts: 1, durationMs: 12},
    {id: "summarize", capability: "summarize-notes", status: "succeeded", attempts: 1, durationMs: 8}
  ],
  evaluation: {
    evaluatorId: "grounding-v1",
    passed: true,
    score: 0.95,
    rubricVersion: "1.0",
    labels: ["grounded", "complete"]
  },
  artifactRefs: ["artifact:output-1"],
  ...overrides
});

test("records bounded metadata, step traces, evaluation and opaque artifact references", async () => {
  const f = await fixture();
  try {
    const result = await f.archive.record(baseRecord());
    assert.equal(result.recorded, true);
    const stored = await f.archive.get("run-1", {scopeId: "tenant-a"});
    assert.equal(stored.steps.length, 2);
    assert.equal(stored.evaluation.score, 0.95);
    assert.deepEqual(stored.artifactRefs, ["artifact:output-1"]);
    assert.equal(Object.hasOwn(stored, "input"), false);
    assert.equal(Object.hasOwn(stored, "output"), false);
  } finally {
    await f.cleanup();
  }
});

test("rejects raw prompts, input/output bodies and unknown fields", async () => {
  const f = await fixture();
  try {
    await assert.rejects(
      f.archive.record({...baseRecord(), input: "private prompt"}),
      /unsupported field: input/
    );
    await assert.rejects(
      f.archive.record({...baseRecord(), output: {answer: "raw model output"}}),
      /unsupported field: output/
    );
    await assert.rejects(
      f.archive.record({...baseRecord(), error: "free-form error may contain secrets"}),
      /unsupported field: error/
    );
  } finally {
    await f.cleanup();
  }
});

test("requires scope IDs and prevents cross-scope reads", async () => {
  const f = await fixture();
  try {
    await f.archive.record(baseRecord());
    await f.archive.record(baseRecord({runId: "run-2", scopeId: "tenant-b"}));
    assert.equal((await f.archive.list({scopeId: "tenant-a"})).length, 1);
    assert.equal(await f.archive.get("run-1", {scopeId: "tenant-b"}), null);
    await assert.rejects(f.archive.list({}), /scopeId/);
  } finally {
    await f.cleanup();
  }
});

test("queries by status, intent, playbook, capability and time window", async () => {
  const f = await fixture();
  try {
    await f.archive.record(baseRecord({runId: "run-1", createdAt: "2026-11-29T09:00:00.000Z"}));
    await f.archive.record(baseRecord({
      runId: "run-2",
      status: "failed",
      createdAt: "2026-11-29T11:00:00.000Z",
      evaluation: {evaluatorId: "quality-v1", passed: false, score: 0.2, labels: ["incomplete"]}
    }));
    const results = await f.archive.query({
      scopeId: "tenant-a",
      status: "completed",
      intent: "research-topic",
      playbookId: "research-v1",
      capability: "summarize-notes",
      since: "2026-11-29T08:00:00.000Z",
      until: "2026-11-29T10:00:00.000Z"
    });
    assert.equal(results.length, 1);
    assert.equal(results[0].runId, "run-1");
  } finally {
    await f.cleanup();
  }
});

test("rejects duplicate run IDs within the same scope but permits another scope", async () => {
  const f = await fixture();
  try {
    await f.archive.record(baseRecord());
    await assert.rejects(f.archive.record(baseRecord()), /already exists/);
    const result = await f.archive.record(baseRecord({scopeId: "tenant-b"}));
    assert.equal(result.recorded, true);
  } finally {
    await f.cleanup();
  }
});

test("enforces bounded total retention", async () => {
  const f = await fixture({maxRecords: 2});
  try {
    await f.archive.record(baseRecord({runId: "run-1"}));
    await f.archive.record(baseRecord({runId: "run-2"}));
    await f.archive.record(baseRecord({runId: "run-3"}));
    assert.deepEqual((await f.archive.list({scopeId: "tenant-a"})).map(x => x.runId), ["run-3", "run-2"]);
    assert.equal((await f.archive.stats({scopeId: "tenant-a"})).count, 2);
  } finally {
    await f.cleanup();
  }
});

test("supports scoped deletion and privacy-oriented scope clearing", async () => {
  const f = await fixture();
  try {
    await f.archive.record(baseRecord());
    await f.archive.record(baseRecord({runId: "run-2", scopeId: "tenant-a"}));
    await f.archive.record(baseRecord({runId: "run-3", scopeId: "tenant-b"}));
    const one = await f.archive.delete("run-1", {scopeId: "tenant-a"});
    assert.equal(one.deleted, true);
    const cleared = await f.archive.clearScope("tenant-a");
    assert.equal(cleared.deletedCount, 1);
    assert.equal((await f.archive.list({scopeId: "tenant-b"})).length, 1);
  } finally {
    await f.cleanup();
  }
});

test("rejects invalid evaluation scores, statuses and duplicate step IDs", async () => {
  const f = await fixture();
  try {
    await assert.rejects(f.archive.record(baseRecord({status: "succeeded"})), /status/);
    await assert.rejects(f.archive.record(baseRecord({
      evaluation: {evaluatorId: "eval", passed: true, score: 1.1}
    })), /between 0 and 1/);
    await assert.rejects(f.archive.record(baseRecord({
      steps: [
        {id: "same", capability: "read", status: "succeeded", attempts: 1},
        {id: "same", capability: "read", status: "succeeded", attempts: 1}
      ]
    })), /unique/);
  } finally {
    await f.cleanup();
  }
});

test("serializes concurrent appends without losing records", async () => {
  const f = await fixture();
  try {
    await Promise.all(Array.from({length: 20}, (_, index) =>
      f.archive.record(baseRecord({runId: "run-" + index}))
    ));
    assert.equal((await f.archive.list({scopeId: "tenant-a", limit: 50})).length, 20);
  } finally {
    await f.cleanup();
  }
});

test("reopens a persisted archive without losing structured history", async () => {
  const f = await fixture();
  try {
    await f.archive.record(baseRecord());
    const reopened = new ExperienceArchive({
      filePath: join(f.root, "experiences.json"),
      clock: () => new Date("2026-11-29T10:00:00.000Z")
    });
    const restored = await reopened.get("run-1", {scopeId: "tenant-a"});
    assert.equal(restored.evaluation.passed, true);
    assert.equal(restored.steps[0].capability, "retrieve-notes");
  } finally {
    await f.cleanup();
  }
});

test("validates archive size settings", () => {
  assert.throws(() => new ExperienceArchive({filePath: "unused.json", maxRecords: 0}), /maxRecords/);
  assert.throws(() => new ExperienceArchive({filePath: "unused.json", maxSteps: 1001}), /maxSteps/);
});
