import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { BoundedTaskMemory } from "../index.js";

test("stores only task metadata and enforces bounded retention", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-memory-"));
  try {
    const memory = new BoundedTaskMemory({ filePath: resolve(root, "history.json"), limit: 2 });
    await memory.record({ taskId: "task-1", agentKey: "qa-agent", outcome: "started" });
    await memory.record({ taskId: "task-2", agentKey: "qa-agent", outcome: "approved" });
    await memory.record({ taskId: "task-3", agentKey: "qa-agent", outcome: "completed" });
    const history = await memory.list();
    assert.deepEqual(history.map(item => item.taskId), ["task-2", "task-3"]);
    assert.equal(Object.hasOwn(history[0], "prompt"), false);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("rejects invalid metadata and clears history", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-memory-"));
  try {
    const memory = new BoundedTaskMemory({ filePath: resolve(root, "history.json") });
    await assert.rejects(memory.record({ taskId: "x", agentKey: "qa-agent", outcome: "unknown" }), /outcome/);
    await memory.record({ taskId: "x", agentKey: "qa-agent", outcome: "failed" });
    await memory.clear();
    assert.deepEqual(await memory.list(), []);
  } finally { await rm(root, { recursive: true, force: true }); }
});
