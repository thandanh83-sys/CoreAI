import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VersionedStateStore } from "../index.js";

async function temporaryDirectory() {
  return mkdtemp(join(tmpdir(), "coreai-state-"));
}

test("saves and loads a validated versioned state", async () => {
  const dir = await temporaryDirectory();
  try {
    const store = new VersionedStateStore({
      filePath: join(dir, "state.json"),
      schemaVersion: 1,
      defaultData: { count: 0 },
      validate: data => Number.isInteger(data.count)
    });
    await store.save({ count: 4 });
    const loaded = await store.load();
    assert.equal(loaded.source, "primary");
    assert.deepEqual(loaded.data, { count: 4 });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("recovers from a corrupt primary using the previous valid backup", async () => {
  const dir = await temporaryDirectory();
  try {
    const path = join(dir, "state.json");
    const store = new VersionedStateStore({ filePath: path, defaultData: { count: 0 } });
    await store.save({ count: 1 });
    await store.save({ count: 2 });
    await writeFile(path, "{broken", "utf8");
    const loaded = await store.load();
    assert.equal(loaded.source, "backup");
    assert.equal(loaded.data.count, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("applies explicit schema migrations", async () => {
  const dir = await temporaryDirectory();
  try {
    const path = join(dir, "state.json");
    await writeFile(path, JSON.stringify({ schemaVersion: 1, data: { value: 5 } }), "utf8");
    const store = new VersionedStateStore({
      filePath: path,
      schemaVersion: 2,
      migrations: { 1: data => ({ ...data, migrated: true }) },
      validate: data => data.migrated === true
    });
    const loaded = await store.load();
    assert.equal(loaded.data.migrated, true);
    assert.equal(loaded.schemaVersion, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("rejects invalid data before writing", async () => {
  const dir = await temporaryDirectory();
  try {
    const store = new VersionedStateStore({
      filePath: join(dir, "state.json"),
      validate: data => typeof data.count === "number"
    });
    await assert.rejects(() => store.save({ count: "bad" }));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
