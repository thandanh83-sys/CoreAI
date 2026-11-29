import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {ExperienceArchive} from "../../../memory_systems/experience_archive/index.js";
import {SkillForge} from "../index.js";

async function fixture(options = {}) {
  const root = await mkdtemp(join(tmpdir(), "coreai-skill-forge-"));
  const archive = new ExperienceArchive({
    filePath: join(root, "experiences.json"),
    clock: () => new Date("2026-11-29T10:00:00.000Z")
  });
  const forge = new SkillForge({archive, ...options});
  return {root, archive, forge, cleanup: () => rm(root, {recursive: true, force: true})};
}

async function addRun(archive, {
  runId,
  taskId = runId,
  scopeId = "workspace-a",
  status = "completed",
  passed = true,
  intent = "research-topic",
  capabilities = ["retrieve-notes", "summarize-notes"],
  createdAt = "2026-11-29T10:00:00.000Z"
}) {
  await archive.record({
    runId,
    taskId,
    scopeId,
    intent,
    status,
    createdAt,
    steps: capabilities.map((capability, index) => ({
      id: "step-" + index,
      capability,
      status: status === "completed" ? "succeeded" : "failed",
      attempts: 1
    })),
    evaluation: {
      evaluatorId: "quality-v1",
      passed,
      score: passed ? 0.9 : 0.2,
      rubricVersion: "1.0",
      labels: passed ? ["grounded"] : ["incomplete"]
    }
  });
}

test("proposes a repeated ordered capability pattern from distinct evaluated tasks", async () => {
  const f = await fixture();
  try {
    for (let i = 1; i <= 3; i++) {
      await addRun(f.archive, {runId: "run-" + i, taskId: "task-" + i});
    }
    const proposals = await f.forge.propose({scopeId: "workspace-a"});
    assert.equal(proposals.length, 1);
    assert.deepEqual(proposals[0].orderedCapabilities, ["retrieve-notes", "summarize-notes"]);
    assert.equal(proposals[0].evidence.successfulEvaluatedRuns, 3);
    assert.equal(proposals[0].evidence.distinctTasks, 3);
    assert.equal(proposals[0].evidence.meanEvaluationScore, 0.9);
    assert.equal(proposals[0].governance.requiresHumanReview, true);
    assert.equal(proposals[0].governance.executable, false);
    assert.equal(proposals[0].governance.autoPublish, false);
    assert.equal(proposals[0].governance.registryWrite, false);
  } finally {
    await f.cleanup();
  }
});

test("does not propose a skill below the repeated-success threshold", async () => {
  const f = await fixture();
  try {
    await addRun(f.archive, {runId: "run-1"});
    await addRun(f.archive, {runId: "run-2"});
    assert.deepEqual(await f.forge.propose({scopeId: "workspace-a"}), []);
  } finally {
    await f.cleanup();
  }
});

test("ignores failed, cancelled, unscored and evaluator-rejected runs", async () => {
  const f = await fixture();
  try {
    await addRun(f.archive, {runId: "run-1", taskId: "task-1"});
    await addRun(f.archive, {runId: "run-2", taskId: "task-2"});
    await addRun(f.archive, {runId: "run-3", taskId: "task-3", passed: false});
    await addRun(f.archive, {runId: "run-4", taskId: "task-4", status: "failed"});
    assert.deepEqual(await f.forge.propose({scopeId: "workspace-a"}), []);
  } finally {
    await f.cleanup();
  }
});

test("requires distinct tasks rather than repeated runs of one task", async () => {
  const f = await fixture();
  try {
    for (let i = 1; i <= 4; i++) {
      await addRun(f.archive, {runId: "run-" + i, taskId: "same-task"});
    }
    assert.deepEqual(await f.forge.propose({scopeId: "workspace-a"}), []);
  } finally {
    await f.cleanup();
  }
});

test("keeps different capability sequences as separate proposals", async () => {
  const f = await fixture();
  try {
    for (let i = 1; i <= 3; i++) {
      await addRun(f.archive, {runId: "a-" + i, taskId: "task-a-" + i});
      await addRun(f.archive, {
        runId: "b-" + i,
        taskId: "task-b-" + i,
        capabilities: ["extract-table", "validate-table"]
      });
    }
    const proposals = await f.forge.propose({scopeId: "workspace-a"});
    assert.equal(proposals.length, 2);
    assert.notEqual(proposals[0].proposalId, proposals[1].proposalId);
  } finally {
    await f.cleanup();
  }
});

test("filters by scope and optional intent", async () => {
  const f = await fixture();
  try {
    for (let i = 1; i <= 3; i++) {
      await addRun(f.archive, {runId: "a-" + i, taskId: "task-a-" + i, scopeId: "workspace-a"});
      await addRun(f.archive, {runId: "b-" + i, taskId: "task-b-" + i, scopeId: "workspace-b", intent: "review-report"});
    }
    const a = await f.forge.propose({scopeId: "workspace-a", intent: "research-topic"});
    const b = await f.forge.propose({scopeId: "workspace-b", intent: "review-report"});
    assert.equal(a.length, 1);
    assert.equal(a[0].scopeId, "workspace-a");
    assert.equal(b.length, 1);
    assert.equal(b[0].intent, "review-report");
  } finally {
    await f.cleanup();
  }
});

test("proposal IDs are deterministic for the same intent and ordered capabilities", async () => {
  const f = await fixture();
  try {
    for (let i = 1; i <= 3; i++) {
      await addRun(f.archive, {runId: "run-" + i, taskId: "task-" + i});
    }
    const first = await f.forge.propose({scopeId: "workspace-a"});
    const second = await f.forge.propose({scopeId: "workspace-a"});
    assert.equal(first[0].proposalId, second[0].proposalId);
  } finally {
    await f.cleanup();
  }
});

test("validates dependencies, thresholds and query limits", async () => {
  assert.throws(() => new SkillForge(), /archive/);
  const f = await fixture();
  try {
    await assert.rejects(f.forge.propose({scopeId: ""}), /scopeId/);
    await assert.rejects(f.forge.propose({scopeId: "workspace-a", limit: 101}), /limit/);
    assert.throws(() => new SkillForge({archive: f.archive, minSuccessfulRuns: 1}), /minSuccessfulRuns/);
  } finally {
    await f.cleanup();
  }
});
