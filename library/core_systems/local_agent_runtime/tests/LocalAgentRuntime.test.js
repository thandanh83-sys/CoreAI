import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VersionedStateStore } from "../../../memory_systems/versioned_state_store/index.js";
import { LocalAgentRuntime } from "../index.js";

const config = {
  decisionThreshold: 48,
  idleAction: "idle",
  goals: [{ id: "focus", action: "take-break", metric: "focus", threshold: 48, weight: 1 }],
  decayPerHour: { focus: 10 },
  offlineDecayMultiplier: 0.5,
  interactions: { "take-break": { effects: { focus: 30 } } }
};

test("coordinates utility agent, state store and lifecycle transitions", async () => {
  const dir = await mkdtemp(join(tmpdir(), "coreai-runtime-"));
  try {
    let now = 100000;
    const store = new VersionedStateStore({
      filePath: join(dir, "agent.json"),
      defaultData: { focus: 80, lastInteractionUnix: 0 }
    });
    const runtime = new LocalAgentRuntime({
      config, store,
      initialState: { focus: 80, lastInteractionUnix: 0 },
      maxOfflineHours: 8,
      clock: () => now
    });
    const initialized = await runtime.initialize({ nowUnix: now });
    assert.equal(initialized.lifecycle, "ready");
    assert.equal(initialized.decision.action, "idle");

    const ticked = await runtime.tick(3600);
    assert.equal(ticked.state.focus, 70);
    assert.equal(ticked.decision.action, "take-break");

    now += 10;
    const interaction = await runtime.interact("take-break", { nowUnix: now });
    assert.equal(interaction.applied, true);
    assert.equal(interaction.snapshot.state.focus, 100);
    assert.equal((await store.load()).data.focus, 100);

    runtime.pause();
    assert.equal(runtime.snapshot().lifecycle, "paused");
    runtime.resume();
    assert.equal(runtime.snapshot().lifecycle, "ready");
    assert.equal((await runtime.stop()).lifecycle, "stopped");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("uses capped offline time during initialization", async () => {
  const dir = await mkdtemp(join(tmpdir(), "coreai-offline-"));
  try {
    const store = new VersionedStateStore({
      filePath: join(dir, "agent.json"),
      defaultData: { focus: 80, lastInteractionUnix: 100 }
    });
    await store.save({ focus: 80, lastInteractionUnix: 100 });
    const runtime = new LocalAgentRuntime({
      config, store,
      initialState: { focus: 80, lastInteractionUnix: 100 },
      maxOfflineHours: 2,
      clock: () => 100000
    });
    const state = await runtime.initialize({ nowUnix: 100000 });
    assert.equal(state.state.focus, 70);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
